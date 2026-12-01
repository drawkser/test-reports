/**
 * Typed client for the Reports API.
 * The base URL is baked in at build time from PUBLIC_API_URL.
 */

export type ReportFormat = "pdf" | "csv";
export type ReportStatus = "available" | "unavailable";

export interface ParamOption {
	value: string;
	label: string;
}

export interface ParamDef {
	name: string;
	label: string;
	/** Known: "date" | "text" | "number" | "select". Unknown types render as text. */
	type: string;
	required: boolean;
	description?: string;
	options?: ParamOption[];
}

/** Why an unavailable report cannot be built yet. */
export interface ReportBlockers {
	/** Legacy stored procedures the report depends on. */
	storedProcedures: string[];
	/** Data, tables or fields that NXT lacks. */
	missingInNxt: string[];
}

export interface ReportDefinition {
	id: string;
	title: string;
	category: string;
	description: string;
	legacyName?: string;
	/** Missing status is treated as "available". */
	status?: ReportStatus;
	unavailableReason?: string;
	blockers?: ReportBlockers;
	params: ParamDef[];
	formats: ReportFormat[];
}

export interface ReportTotal {
	label: string;
	value: string;
}

export interface GeneratedReport {
	id: number;
	file_id: string;
	report: { id: string; title: string };
	params: Record<string, string>;
	created_at: string;
	files: { pdf: string | null; csv: string | null };
	summary: { rows: number; totals: ReportTotal[] } | null;
}

export interface ServiceHealth {
	ok: boolean;
	error?: string;
}

export interface Health {
	status: "ok" | "degraded";
	d1: ServiceHealth;
	nxt: ServiceHealth;
}

export class ApiError extends Error {
	/** HTTP status, or 0 when the service could not be reached. */
	readonly status: number;

	constructor(message: string, status: number) {
		super(message);
		this.name = "ApiError";
		this.status = status;
	}
}

export const API_BASE = String(import.meta.env.PUBLIC_API_URL ?? "").replace(/\/+$/, "");

interface RequestOptions {
	method?: "GET" | "POST";
	body?: unknown;
	timeoutMs?: number;
	/** Per-status fallback messages when the response has no usable `error`. */
	messages?: Record<number, string>;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
	const { method = "GET", body, timeoutMs = 20_000, messages = {} } = options;
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);

	let res: Response;
	try {
		res = await fetch(`${API_BASE}${path}`, {
			method,
			signal: controller.signal,
			headers: body === undefined ? undefined : { "Content-Type": "application/json" },
			body: body === undefined ? undefined : JSON.stringify(body),
		});
	} catch {
		throw new ApiError(
			controller.signal.aborted
				? "The request timed out. Please try again."
				: "Could not reach the reports service. Check your connection and try again.",
			0,
		);
	} finally {
		clearTimeout(timer);
	}

	const data: unknown = await res.json().catch(() => null);

	if (!res.ok) {
		const serverMessage =
			data && typeof data === "object" && typeof (data as { error?: unknown }).error === "string"
				? (data as { error: string }).error
				: "";
		let message = messages[res.status] ?? serverMessage;
		if (res.status >= 500 && (!serverMessage || /^internal error$/i.test(serverMessage))) {
			message =
				messages[res.status] ??
				"The reports service ran into a problem. Please try again; if it keeps happening, contact your administrator.";
		}
		throw new ApiError(message || `Request failed (${res.status}).`, res.status);
	}
	if (data === null) throw new ApiError("The reports service returned an unreadable response.", res.status);
	return data as T;
}

function normalizeReport(raw: GeneratedReport): GeneratedReport {
	return {
		...raw,
		report: raw.report ?? { id: "", title: "Report" },
		params: raw.params ?? {},
		files: { pdf: raw.files?.pdf ?? null, csv: raw.files?.csv ?? null },
		summary: raw.summary
			? { rows: Number(raw.summary.rows) || 0, totals: raw.summary.totals ?? [] }
			: null,
	};
}

export async function getHealth(): Promise<Health> {
	return request<Health>("/health", { timeoutMs: 10_000 });
}

export async function getReports(): Promise<ReportDefinition[]> {
	const data = await request<{ reports: ReportDefinition[] }>("/reports");
	return (data.reports ?? []).map((r) => ({
		...r,
		category: r.category || "Other",
		description: r.description ?? "",
		params: r.params ?? [],
		formats: r.formats ?? [],
	}));
}

export async function generateReport(
	reportId: string,
	params: Record<string, string>,
): Promise<GeneratedReport> {
	const data = await request<GeneratedReport>(`/reports/${encodeURIComponent(reportId)}`, {
		method: "POST",
		body: params,
		// Generation queries a remote database and can take a while.
		timeoutMs: 120_000,
	});
	return normalizeReport(data);
}

export async function getHistory(limit = 20): Promise<GeneratedReport[]> {
	const data = await request<{ items: GeneratedReport[] }>(`/reports/history?limit=${limit}`);
	return (data.items ?? []).map(normalizeReport);
}

export async function getFileInfo(fileId: string): Promise<GeneratedReport> {
	const data = await request<GeneratedReport>(`/files/${encodeURIComponent(fileId)}/info`);
	return normalizeReport(data);
}

/** PDF URL that renders in the browser instead of downloading. */
export function inlineUrl(fileUrl: string): string {
	try {
		const url = new URL(fileUrl);
		url.searchParams.set("disposition", "inline");
		return url.toString();
	} catch {
		return `${fileUrl}${fileUrl.includes("?") ? "&" : "?"}disposition=inline`;
	}
}

export function isAvailable(report: ReportDefinition): boolean {
	return report.status !== "unavailable";
}
