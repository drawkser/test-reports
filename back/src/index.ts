import { getSessionUser, login, logout, type SessionUser } from "./auth";
import { missingNxtConfig, withNxt } from "./nxt";
import { GAPS_WITH_REPORTS, getReport, getReportModule, REPORTS } from "./reports/registry";
import { ReportInputError } from "./reports/shared/params";
import { toCatalogEntry, type Format, type Params, type ReportSummary } from "./reports/types";

type Click = {
	id: number;
	created_at: string;
	file_id: string;
	file_url: string;
};

type ReportRow = {
	id: number;
	report: string;
	params: string;
	created_at: string;
	file_id: string;
	formats: string | null;
	summary: string | null;
	generated_by: string | null;
};

const CONTENT_TYPES: Record<Format, string> = {
	csv: "text/csv; charset=utf-8",
	pdf: "application/pdf",
};

function corsHeaders(env: Env): Record<string, string> {
	return {
		"Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
		"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
		"Access-Control-Allow-Headers": "Content-Type",
		"Access-Control-Expose-Headers": "Content-Disposition",
		Vary: "Origin",
	};
}

function json(env: Env, body: unknown, status = 200, headers: Record<string, string> = {}): Response {
	return Response.json(body, { status, headers: { ...corsHeaders(env), ...headers } });
}

/** Public base URL of the API: the front origin + "/api" when called through the front Worker. */
function apiBase(request: Request): string {
	const url = new URL(request.url);
	return url.origin + (url.pathname === "/api" || url.pathname.startsWith("/api/") ? "/api" : "");
}

const reportKey = (fileId: string, format: Format) => `reports/${fileId}.${format}`;

// Error details as plain fields (Cloudflare's log view can drop an Error's message).
function describeError(err: unknown): { name?: string; code?: string; message: string } {
	const e = err as { name?: string; code?: string; message?: string };
	return { name: e?.name, code: e?.code, message: e?.message ?? String(err) };
}

async function check(name: string, fn: () => Promise<unknown>): Promise<{ ok: boolean; error?: string }> {
	try {
		await fn();
		return { ok: true };
	} catch (err) {
		const details = describeError(err);
		console.error(`${name} health check failed: ${JSON.stringify(details)}`);
		// Only the error code/type is returned publicly, never hosts or credentials.
		return { ok: false, error: details.code ?? details.name ?? "Error" };
	}
}

async function health(env: Env): Promise<Response> {
	const [d1, nxt] = await Promise.all([
		check("D1", () => env.DB.prepare("SELECT 1").first()),
		check("NXT", () => withNxt(env, (conn) => conn.query("SELECT 1"))),
	]);
	const ok = d1.ok && nxt.ok;
	// Setting names only (never values), to spot variables missing in Cloudflare.
	const missing = missingNxtConfig(env);
	const nxtStatus = missing.length > 0 ? { ...nxt, missing } : nxt;
	return json(env, { status: ok ? "ok" : "degraded", d1, nxt: nxtStatus }, ok ? 200 : 503);
}

// Creates a click record and a CSV file in R2 describing it.
async function createClick(request: Request, env: Env): Promise<Response> {
	const fileId = crypto.randomUUID();
	const createdAt = new Date().toISOString();
	const fileUrl = `${apiBase(request)}/files/${fileId}`;

	const click = await env.DB.prepare(
		"INSERT INTO clicks (created_at, file_id, file_url) VALUES (?, ?, ?) RETURNING *",
	)
		.bind(createdAt, fileId, fileUrl)
		.first<Click>();
	if (!click) throw new Error("Insert returned no row");

	const csv = `id,created_at,file_id\n${click.id},${click.created_at},${click.file_id}\n`;
	try {
		await env.FILES.put(`clicks/${fileId}.csv`, csv, {
			httpMetadata: { contentType: CONTENT_TYPES.csv },
		});
	} catch (err) {
		// Don't leave a record pointing at a file that doesn't exist.
		await env.DB.prepare("DELETE FROM clicks WHERE id = ?").bind(click.id).run();
		throw err;
	}

	return json(env, click, 201);
}

function parseJson<T>(value: string | null, fallback: T): T {
	if (!value) return fallback;
	try {
		return JSON.parse(value) as T;
	} catch {
		return fallback;
	}
}

function rowFormats(row: ReportRow): Format[] {
	return parseJson<Format[]>(row.formats, ["csv"]); // rows from before PDFs existed are CSV only
}

/** Public shape of a generated report (POST /reports/:id, history, file info). */
function toGeneratedReport(row: ReportRow, origin: string) {
	const formats = rowFormats(row);
	const url = (format: Format) =>
		formats.includes(format) ? `${origin}/files/${row.file_id}?format=${format}` : null;
	return {
		id: row.id,
		file_id: row.file_id,
		report: { id: row.report, title: getReport(row.report)?.title ?? row.report },
		params: parseJson<Params>(row.params, {}),
		created_at: row.created_at,
		files: { pdf: url("pdf"), csv: url("csv") },
		// null for reports generated before summaries were stored.
		summary: parseJson<ReportSummary | null>(row.summary, null),
		generated_by: row.generated_by,
	};
}

const REPORT_COLUMNS = "id, report, params, created_at, file_id, formats, summary, generated_by";

async function generateReport(reportId: string, request: Request, env: Env, user: SessionUser): Promise<Response> {
	const report = getReport(reportId);
	if (!report) return json(env, { error: "Unknown report" }, 404);
	if (report.status !== "available") {
		return json(env, { error: `This report is not available yet: ${report.unavailableReason}` }, 409);
	}

	const params = report.parseParams(await request.json().catch(() => null));
	if (typeof params === "string") return json(env, { error: params }, 400);

	const now = new Date();
	let output;
	try {
		output = await withNxt(env, (conn) => report.generate({ conn, now }, params));
	} catch (err) {
		if (err instanceof ReportInputError) return json(env, { error: err.message }, 400);
		throw err;
	}

	const fileId = crypto.randomUUID();
	const files: [Format, string | Uint8Array][] = [["csv", output.csv]];
	if (output.pdf) files.unshift(["pdf", output.pdf]);
	const formats = files.map(([format]) => format);

	await Promise.all(
		files.map(([format, body]) =>
			env.FILES.put(reportKey(fileId, format), body, {
				httpMetadata: { contentType: CONTENT_TYPES[format] },
				customMetadata: { filename: `${output.filename}.${format}` },
			}),
		),
	);

	try {
		const row = await env.DB.prepare(
			`INSERT INTO reports (report, params, created_at, file_id, file_url, formats, summary, generated_by)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING ${REPORT_COLUMNS}`,
		)
			.bind(
				report.id,
				JSON.stringify(params),
				now.toISOString(),
				fileId,
				`${apiBase(request)}/files/${fileId}`,
				JSON.stringify(formats),
				JSON.stringify(output.summary),
				user.username,
			)
			.first<ReportRow>();
		if (!row) throw new Error("Insert returned no row");
		return json(env, toGeneratedReport(row, apiBase(request)), 201);
	} catch (err) {
		// Don't leave orphaned files without a record.
		await Promise.all(formats.map((f) => env.FILES.delete(reportKey(fileId, f)).catch(() => {})));
		throw err;
	}
}

/**
 * Runs a report (draft or ready) like POST /reports/:id but stores nothing, and returns everything a
 * developer needs to debug it: SQL, bound values, timings, sample rows and the built data.
 */
async function debugReport(reportId: string, request: Request, env: Env): Promise<Response> {
	const report = getReportModule(reportId);
	if (!report) return json(env, { error: getReport(reportId) ? "This report has no module yet" : "Unknown report" }, 404);

	const params = report.parseParams(await request.json().catch(() => null));
	if (typeof params === "string") return json(env, { error: params }, 400);

	try {
		return json(env, await withNxt(env, (conn) => report.debug({ conn, now: new Date() }, params)));
	} catch (err) {
		if (err instanceof ReportInputError) return json(env, { error: err.message }, 400);
		throw err;
	}
}

async function reportHistory(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url);
	const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 20, 1), 100);
	// Optional ?report=<id> limits the history to one report.
	const reportId = url.searchParams.get("report");
	const stmt = reportId
		? env.DB.prepare(`SELECT ${REPORT_COLUMNS} FROM reports WHERE report = ? ORDER BY id DESC LIMIT ?`).bind(
				reportId,
				limit,
			)
		: env.DB.prepare(`SELECT ${REPORT_COLUMNS} FROM reports ORDER BY id DESC LIMIT ?`).bind(limit);
	const { results } = await stmt.all<ReportRow>();
	return json(env, { items: results.map((row) => toGeneratedReport(row, apiBase(request))) });
}

async function findReportRow(env: Env, fileId: string): Promise<ReportRow | null> {
	return env.DB.prepare(`SELECT ${REPORT_COLUMNS} FROM reports WHERE file_id = ?`).bind(fileId).first<ReportRow>();
}

async function fileInfo(fileId: string, request: Request, env: Env): Promise<Response> {
	const row = await findReportRow(env, fileId);
	if (!row) return json(env, { error: "File not found" }, 404);
	return json(env, toGeneratedReport(row, apiBase(request)));
}

// Downloads a stored file (report PDF/CSV or click CSV) by its file_id.
// Query: ?format=pdf|csv (default: PDF when available), ?disposition=inline to display instead of download.
async function downloadFile(fileId: string, request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url);
	const requested = url.searchParams.get("format");
	if (requested && requested !== "pdf" && requested !== "csv") {
		return json(env, { error: "format must be pdf or csv" }, 400);
	}

	let key: string | null = null;
	const row = await findReportRow(env, fileId);
	if (row) {
		const formats = rowFormats(row);
		const format = (requested as Format | null) ?? (formats.includes("pdf") ? "pdf" : "csv");
		if (formats.includes(format)) key = reportKey(fileId, format);
	} else if (!requested || requested === "csv") {
		const click = await env.DB.prepare("SELECT file_id FROM clicks WHERE file_id = ?").bind(fileId).first();
		if (click) key = `clicks/${fileId}.csv`;
	}

	const object = key ? await env.FILES.get(key) : null;
	if (!object) return json(env, { error: "File not found" }, 404);

	const filename = object.customMetadata?.filename ?? key!.split("/").pop()!;
	const disposition = url.searchParams.get("disposition") === "inline" ? "inline" : "attachment";
	return new Response(object.body, {
		headers: {
			...corsHeaders(env),
			"Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream",
			"Content-Disposition": `${disposition}; filename="${filename}"`,
			// Stored files never change after generation, so browsers can keep them.
			"Cache-Control": "private, max-age=31536000, immutable",
		},
	});
}

export default {
	async fetch(request, env): Promise<Response> {
		const rawPath = new URL(request.url).pathname;
		// The front Worker forwards /api/* here (same origin); direct calls have no prefix.
		const pathname = rawPath === "/api" || rawPath.startsWith("/api/") ? rawPath.slice(4) || "/" : rawPath;
		const { method } = request;

		if (method === "OPTIONS") {
			return new Response(null, { status: 204, headers: corsHeaders(env) });
		}

		try {
			// Public endpoints.
			if (method === "GET" && pathname === "/health") return await health(env);
			if (method === "POST" && pathname === "/auth/login") {
				return await login(request, env, (body, status, headers) => json(env, body, status, headers));
			}
			if (method === "POST" && pathname === "/auth/logout") return logout(request);

			// Everything else requires a signed-in NXT user.
			const user = await getSessionUser(request, env);
			if (!user) return json(env, { error: "Unauthorized" }, 401);

			if (method === "GET" && pathname === "/auth/me") return json(env, { user });
			if (method === "POST" && pathname === "/clicks") return await createClick(request, env);
			if (method === "GET" && pathname === "/reports") {
				// Static per deployment: let browsers reuse it for a few minutes.
				const res = json(env, { reports: REPORTS.map(toCatalogEntry), gaps: GAPS_WITH_REPORTS });
				res.headers.set("Cache-Control", "public, max-age=300");
				return res;
			}
			if (method === "GET" && pathname === "/reports/history") return await reportHistory(request, env);

			const generate = pathname.match(/^\/reports\/([a-z0-9-]+)$/);
			if (method === "POST" && generate) return await generateReport(generate[1], request, env, user);

			const debug = pathname.match(/^\/reports\/([a-z0-9-]+)\/debug$/);
			if (method === "POST" && debug) return await debugReport(debug[1], request, env);

			const info = pathname.match(/^\/files\/([^/]+)\/info$/);
			if (method === "GET" && info) return await fileInfo(decodeURIComponent(info[1]), request, env);

			const file = pathname.match(/^\/files\/([^/]+)$/);
			if (method === "GET" && file) return await downloadFile(decodeURIComponent(file[1]), request, env);

			return json(env, { error: "Not found" }, 404);
		} catch (err) {
			console.error(`${method} ${pathname} failed: ${JSON.stringify(describeError(err))}`);
			return json(env, { error: "Internal error" }, 500);
		}
	},
} satisfies ExportedHandler<Env>;
