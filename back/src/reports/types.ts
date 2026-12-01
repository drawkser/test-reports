import type { Connection } from "mysql2/promise";

export type ParamType = "date" | "text" | "number" | "select";

export interface ParamDef {
	name: string;
	label: string;
	type: ParamType;
	required: boolean;
	description?: string;
	options?: { value: string; label: string }[];
}

export type Format = "pdf" | "csv";
export type Params = Record<string, string>;

export interface ReportSummary {
	rows: number;
	totals: { label: string; value: string }[];
}

export interface ReportOutput {
	/** File name without extension, e.g. "daily-land-transfer-collections_2026-11-01_2026-11-30". */
	filename: string;
	csv: string;
	pdf?: Uint8Array;
	summary: ReportSummary;
}

export interface GenerateContext {
	conn: Connection;
	/** Time the report was run (shown as the print date on legacy layouts). */
	now: Date;
}

interface ReportBase {
	id: string;
	title: string;
	category: string;
	description: string;
	/** Name of the report in the old CCS Workstation. */
	legacyName?: string;
}

export interface AvailableReport extends ReportBase {
	status: "available";
	params: ParamDef[];
	formats: Format[];
	/** Validates the request body. Returns the clean params, or an error message. */
	parseParams(body: unknown): Params | string;
	generate(ctx: GenerateContext, params: Params): Promise<ReportOutput>;
}

export interface UnavailableReport extends ReportBase {
	status: "unavailable";
	/** Super short reason shown to users, e.g. "Needs stored procedures". */
	unavailableReason: string;
	/** What has to exist before the report can be built. */
	blockers: {
		/** Legacy stored procedures the report depends on. */
		storedProcedures: string[];
		/** Data (tables/fields) the NXT database doesn't have. */
		missingInNxt: string[];
		/** How the legacy report gets its data and exactly what is missing to rebuild it. */
		details: string;
		/** Legacy source files to start from (LegacyWorkstation/CCSWorkstationLegacy/SourceCode). */
		legacySources: string[];
	};
}

export type ReportDefinition = AvailableReport | UnavailableReport;

/** Public catalog entry (what GET /reports returns). */
export function toCatalogEntry(report: ReportDefinition) {
	const base = {
		id: report.id,
		title: report.title,
		category: report.category,
		description: report.description,
		legacyName: report.legacyName,
		status: report.status,
	};
	return report.status === "available"
		? { ...base, params: report.params, formats: report.formats }
		: { ...base, unavailableReason: report.unavailableReason, blockers: report.blockers, params: [], formats: [] };
}
