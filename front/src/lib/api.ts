/**
 * Typed client for the Reports API.
 * The API is same-origin under /api: Astro proxies it in development and the
 * front Worker forwards it in production. The session is an HttpOnly cookie.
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

export type Effort = "S" | "M" | "L";

/** How to build an unavailable report, written for NXT developers who don't know the legacy app. */
export interface ReportPlan {
	/** What the report is for and who uses it (plain language). */
	shows: string;
	/** Ids of the gaps (see `Gap`) that must be closed first. */
	needs: string[];
	/** Legacy stored procedures the report runs, if any. */
	procedures: string[];
	/** Concrete steps to build the report once the gaps are closed. */
	buildPlan: string[];
	effort: Effort;
	notes?: string;
}

/** Something missing in NXT that blocks one or more reports. */
export interface Gap {
	id: string;
	title: string;
	summary: string;
	whatItIs: string;
	whyReportsNeedIt: string;
	legacySource: string;
	nxtToday: string;
	howToImplement: string[];
	effort: Effort;
	openQuestions: string[];
	/** Ids of the reports this gap blocks. */
	reports: string[];
}

export interface Catalog {
	reports: ReportDefinition[];
	gaps: Gap[];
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
	/** Build guide; present on unavailable reports. */
	plan?: ReportPlan;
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
	/** Username of whoever generated it; null for reports made before sign-in existed. */
	generated_by: string | null;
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

export const API_BASE = "/api";

export interface User {
	id: number | string;
	username: string;
	name: string;
}

let unauthorizedHandler: (() => void) | null = null;

/** Called whenever a request (other than sign-in itself) is rejected with 401. */
export function onUnauthorized(handler: () => void): void {
	unauthorizedHandler = handler;
}

interface RequestOptions {
	method?: "GET" | "POST";
	body?: unknown;
	timeoutMs?: number;
	/** Per-status fallback messages when the response has no usable `error`. */
	messages?: Record<number, string>;
	/** Set for calls where 401 is an expected answer (session check, sign-in). */
	silent401?: boolean;
	/** Set for calls that answer 204 with no body. */
	noContent?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
	const { method = "GET", body, timeoutMs = 20_000, messages = {}, silent401 = false, noContent = false } = options;
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);

	let res: Response;
	try {
		res = await fetch(`${API_BASE}${path}`, {
			method,
			credentials: "same-origin",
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

	if (res.status === 401 && !silent401) {
		unauthorizedHandler?.();
		throw new ApiError("Your session has expired. Sign in again.", 401);
	}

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
	if (noContent) return undefined as T;
	if (data === null) throw new ApiError("The reports service returned an unreadable response.", res.status);
	return data as T;
}

function normalizeReport(raw: GeneratedReport): GeneratedReport {
	return {
		...raw,
		report: raw.report ?? { id: "", title: "Report" },
		generated_by: raw.generated_by ?? null,
		params: raw.params ?? {},
		files: { pdf: raw.files?.pdf ?? null, csv: raw.files?.csv ?? null },
		summary: raw.summary
			? { rows: Number(raw.summary.rows) || 0, totals: raw.summary.totals ?? [] }
			: null,
	};
}

/** Current session's user, or null when not signed in. */
export async function getSession(): Promise<User | null> {
	try {
		const data = await request<{ user: User }>("/auth/me", { silent401: true, timeoutMs: 15_000 });
		return data.user ?? null;
	} catch (err) {
		if (err instanceof ApiError && err.status === 401) return null;
		throw err;
	}
}

export async function login(username: string, password: string): Promise<User> {
	const data = await request<{ user: User }>("/auth/login", {
		method: "POST",
		body: { username, password },
		silent401: true,
		messages: {
			401: "The username or password is incorrect.",
			429: "Too many sign-in attempts. Wait a moment and try again.",
		},
	});
	return data.user;
}

export async function logout(): Promise<void> {
	await request<void>("/auth/logout", { method: "POST", noContent: true, silent401: true });
}

export async function getHealth(): Promise<Health> {
	return request<Health>("/health", { timeoutMs: 10_000 });
}

const EFFORTS: readonly Effort[] = ["S", "M", "L"];
const toEffort = (value: unknown): Effort => (EFFORTS.includes(value as Effort) ? (value as Effort) : "M");
const strings = (value: unknown): string[] =>
	Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && v.trim() !== "") : [];
const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/** The report catalog and the NXT gaps that block its unavailable reports. */
export async function getReports(): Promise<Catalog> {
	const data = await request<{ reports?: ReportDefinition[]; gaps?: Gap[] }>("/reports");
	const reports: ReportDefinition[] = (data.reports ?? []).map((r) => ({
		...r,
		category: r.category || "Other",
		description: r.description ?? "",
		params: r.params ?? [],
		formats: r.formats ?? [],
		plan: r.plan
			? {
					shows: text(r.plan.shows),
					needs: strings(r.plan.needs),
					procedures: strings(r.plan.procedures),
					buildPlan: strings(r.plan.buildPlan),
					effort: toEffort(r.plan.effort),
					notes: text(r.plan.notes) || undefined,
				}
			: undefined,
	}));

	const gaps: Gap[] = (data.gaps ?? []).map((g) => {
		// Older API versions don't list the blocked reports; derive them from the plans.
		const derived = reports.filter((r) => r.plan?.needs.includes(g.id)).map((r) => r.id);
		return {
			id: g.id,
			title: text(g.title) || g.id,
			summary: text(g.summary),
			whatItIs: text(g.whatItIs),
			whyReportsNeedIt: text(g.whyReportsNeedIt),
			legacySource: text(g.legacySource),
			nxtToday: text(g.nxtToday),
			howToImplement: strings(g.howToImplement),
			effort: toEffort(g.effort),
			openQuestions: strings(g.openQuestions),
			reports: Array.isArray(g.reports) ? strings(g.reports) : derived,
		};
	});
	return { reports, gaps };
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

/** Generated reports, newest first; pass `reportId` for one report's history. */
export async function getHistory(reportId: string | null = null, limit = 20): Promise<GeneratedReport[]> {
	const query = new URLSearchParams({ limit: String(limit) });
	if (reportId) query.set("report", reportId);
	const data = await request<{ items: GeneratedReport[] }>(`/reports/history?${query}`);
	return (data.items ?? []).map(normalizeReport);
}

export async function getFileInfo(fileId: string): Promise<GeneratedReport> {
	const data = await request<GeneratedReport>(`/files/${encodeURIComponent(fileId)}/info`);
	return normalizeReport(data);
}

/** PDF URL that renders in the browser instead of downloading. */
export function inlineUrl(fileUrl: string): string {
	try {
		const url = new URL(fileUrl, window.location.origin);
		url.searchParams.set("disposition", "inline");
		return url.toString();
	} catch {
		return `${fileUrl}${fileUrl.includes("?") ? "&" : "?"}disposition=inline`;
	}
}

export function isAvailable(report: ReportDefinition): boolean {
	return report.status !== "unavailable";
}
