/**
 * The shape every report module follows, and the single place that runs one.
 *
 *   county header ─┐
 *   query.sql ─────┼─► build (pure) ─► ReportData ─┬─► renderCsv
 *                  │                               └─► renderPdf
 *
 * A report folder only declares its pieces (see ./README.md and ./_template/). `defineReport()` wires them
 * into the `AvailableReport` shape the HTTP API already uses, measures every stage, logs one line per
 * run, and adds `debug()` for `POST /reports/:id/debug`.
 */
import type { Connection } from 'mysql2/promise';
import { getCountyHeader, type CountyHeader } from './shared/county';
import type { SqlValue } from './shared/sql';
import type { AvailableReport, Format, GenerateContext, ParamDef, Params, ReportOutput, ReportSummary } from './types';

/**
 * "draft": compiles and can be inspected with the debug endpoint, but users keep seeing the legacy
 * report as unavailable. "ready": published in the catalog (replaces the unavailable entry with the same id).
 */
export type ReportStatus = 'draft' | 'ready';

export interface ReportMeta {
	/** URL id, kebab-case, same as the folder name. */
	id: string;
	title: string;
	/** Catalog group, e.g. "Ledger", "Payments". */
	category: string;
	/** One sentence shown in the catalog. */
	description: string;
	/** Name of the report in the old CCS Workstation. */
	legacyName?: string;
	formats: Format[];
	status: ReportStatus;
}

/** What `build` gets besides rows and params. Passed in so `build` stays pure and testable. */
export interface BuildContext {
	/** meta.title */
	title: string;
	county: CountyHeader;
	/** Time the report was run (the "Printed …" stamp). */
	now: Date;
}

/** The title block printed at the top of every legacy report (PDF page header and first CSV rows). */
export interface ReportHeader {
	title: string;
	registerLine: string;
	countyLine: string;
	/** Report-specific, e.g. "11/01/2026 - 11/30/2026". */
	rangeLine: string;
	printedAt: Date;
}

/** Builds the standard header from the build context plus the report's own range line. */
export function reportHeader(ctx: BuildContext, rangeLine: string): ReportHeader {
	return {
		title: ctx.title,
		registerLine: ctx.county.registerLine,
		countyLine: ctx.county.countyLine,
		rangeLine,
		printedAt: ctx.now,
	};
}

export interface ReportQuery<P, Row> {
	/** Contents of query.sql, exactly as written (comments included). */
	sql: string;
	/** Values for the `?` placeholders of query.sql, in the order they appear. */
	bind(params: P): SqlValue[];
	/** Runs the query (with the row cap) and returns typed rows. */
	fetch(conn: Connection, params: P): Promise<Row[]>;
}

/**
 * One report. P = validated params (a `type`, not an `interface`), Row = one raw query row,
 * Data = everything the renderers need, already formatted.
 */
export interface ReportModule<P extends Params, Row, Data> {
	meta: ReportMeta;
	/** Inputs the front shows for this report. */
	params: ParamDef[];
	/** Validates the request body: the clean params, or an error message for the user (HTTP 400). */
	parseParams(body: unknown): P | string;
	query: ReportQuery<P, Row>;
	/** PURE: rows → formatted lines, groups and totals. No I/O, no SQL, no PDF. */
	build(rows: Row[], params: P, ctx: BuildContext): Data;
	/** Row count and totals shown in the app after generating. */
	summary(data: Data): ReportSummary;
	/** Download file name without extension. */
	filename(params: P): string;
	renderPdf(data: Data): Promise<Uint8Array>;
	renderCsv(data: Data): string;
}

/** Milliseconds per stage. In production Workers, CPU-only stages (build/csv/pdf) can read 0: the clock only advances on I/O. */
export interface StageTimings {
	countyMs?: number;
	queryMs?: number;
	buildMs?: number;
	csvMs?: number;
	pdfMs?: number;
	totalMs?: number;
}

const DEBUG_SAMPLE = 50;

/** What `POST /reports/:id/debug` returns. */
export interface ReportDebug {
	report: string;
	status: ReportStatus;
	params: Params;
	sql: string;
	boundParams: SqlValue[];
	timings: StageTimings;
	rowCount: number;
	/** First 50 raw query rows. */
	rows: unknown[];
	/** The built ReportData, arrays longer than 50 items cut to 50. */
	data: unknown;
	summary: ReportSummary;
	output: { csvBytes: number; pdfBytes: number };
}

/** A defined report: the `AvailableReport` shape used by the HTTP API, plus its module and a debug run. */
export interface DefinedReport extends AvailableReport {
	meta: ReportMeta;
	debug(ctx: GenerateContext, params: Params): Promise<ReportDebug>;
}

/** Runs `fn`, storing its duration in `timings[key]`. */
async function timed<T>(timings: StageTimings, key: keyof StageTimings, fn: () => T | Promise<T>): Promise<T> {
	const start = performance.now();
	try {
		return await fn();
	} finally {
		timings[key] = Math.round(performance.now() - start);
	}
}

/** Cuts every array longer than `max` (at any depth) and makes bigint values JSON-safe. */
function truncateArrays(value: unknown, max: number): unknown {
	if (typeof value === 'bigint') return value.toString();
	if (Array.isArray(value)) {
		const items = value.slice(0, max).map((v) => truncateArrays(v, max));
		return value.length > max ? [...items, `… ${value.length - max} more`] : items;
	}
	if (value && typeof value === 'object' && !(value instanceof Date)) {
		return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, truncateArrays(v, max)]));
	}
	return value;
}

const describe = (err: unknown) => (err as Error)?.message ?? String(err);

/** Wires a report module into the API: county header → fetch → build → csv/pdf, timed and logged. */
export function defineReport<P extends Params, Row, Data>(module: ReportModule<P, Row, Data>): DefinedReport {
	const { meta } = module;

	/** county → query → build. `stage` is updated as it goes so failures can say where they happened. */
	async function load(conn: Connection, params: P, now: Date, timings: StageTimings, progress: { stage: string }) {
		progress.stage = 'county';
		const county = await timed(timings, 'countyMs', () => getCountyHeader(conn));
		progress.stage = 'query';
		const rows = await timed(timings, 'queryMs', () => module.query.fetch(conn, params));
		progress.stage = 'build';
		const data = await timed(timings, 'buildMs', () => module.build(rows, params, { title: meta.title, county, now }));
		return { rows, data };
	}

	async function render(data: Data, timings: StageTimings, progress: { stage: string }) {
		progress.stage = 'csv';
		const csv = await timed(timings, 'csvMs', () => module.renderCsv(data));
		progress.stage = 'pdf';
		const pdf = await timed(timings, 'pdfMs', () => module.renderPdf(data));
		return { csv, pdf };
	}

	/** Shared by generate and debug: runs everything and logs one structured line. */
	async function run(event: string, conn: Connection, rawParams: Params, now: Date) {
		// parseParams already validated the body into P before the API calls generate/debug.
		const params = rawParams as P;
		const timings: StageTimings = {};
		const progress = { stage: 'start' };
		const started = performance.now();
		try {
			const { rows, data } = await load(conn, params, now, timings, progress);
			const { csv, pdf } = await render(data, timings, progress);
			timings.totalMs = Math.round(performance.now() - started);
			console.log(JSON.stringify({ event, report: meta.id, params, ok: true, rowCount: rows.length, timings }));
			return { params, rows, data, csv, pdf, timings };
		} catch (err) {
			timings.totalMs = Math.round(performance.now() - started);
			console.error(JSON.stringify({ event, report: meta.id, params, ok: false, stage: progress.stage, error: describe(err), timings }));
			throw err;
		}
	}

	return {
		id: meta.id,
		title: meta.title,
		category: meta.category,
		description: meta.description,
		legacyName: meta.legacyName,
		status: 'available',
		params: module.params,
		formats: meta.formats,
		meta,
		parseParams: (body) => module.parseParams(body),

		async generate({ conn, now }, rawParams): Promise<ReportOutput> {
			const { params, data, csv, pdf } = await run('report.run', conn, rawParams, now);
			return { filename: module.filename(params), csv, pdf, summary: module.summary(data) };
		},

		async debug({ conn, now }, rawParams): Promise<ReportDebug> {
			const { params, rows, data, csv, pdf, timings } = await run('report.debug', conn, rawParams, now);
			return {
				report: meta.id,
				status: meta.status,
				params,
				sql: module.query.sql,
				boundParams: module.query.bind(params),
				timings,
				rowCount: rows.length,
				rows: rows.slice(0, DEBUG_SAMPLE),
				data: truncateArrays(data, DEBUG_SAMPLE),
				summary: module.summary(data),
				output: { csvBytes: new TextEncoder().encode(csv).length, pdfBytes: pdf.length },
			};
		},
	};
}
