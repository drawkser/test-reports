import type { Connection, RowDataPacket } from "mysql2/promise";
import type { ParamDef, Params } from "./types";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(v: unknown): v is string {
	return typeof v === "string" && DATE_RE.test(v) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);
}

/** Standard "From / To" receipt date range parameters. */
export const DATE_RANGE_PARAMS: ParamDef[] = [
	{ name: "from", label: "From", type: "date", required: true, description: "First receipt date (inclusive)" },
	{ name: "to", label: "To", type: "date", required: true, description: "Last receipt date (inclusive)" },
];

/** Longest date range a report may cover (keeps queries and PDFs small). */
export const MAX_RANGE_DAYS = 366;
/** Most rows a single report may contain; larger requests must narrow their parameters. */
export const MAX_REPORT_ROWS = 10_000;

/** A problem with the request the user can fix (returned as HTTP 400 with this message). */
export class ReportInputError extends Error {}

export function parseDateRange(body: unknown): Params | string {
	const { from, to } = (body ?? {}) as Record<string, unknown>;
	if (!isIsoDate(from) || !isIsoDate(to)) return "`from` and `to` must be dates in YYYY-MM-DD format";
	if (from > to) return "`from` must be on or before `to`";
	const days = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
	if (days > MAX_RANGE_DAYS) return `The date range can't be longer than ${MAX_RANGE_DAYS} days`;
	return { from, to };
}

/** SQL suffix that fetches one row past the cap so `assertRowLimit` can detect overflow cheaply. */
export const ROW_LIMIT_SQL = `LIMIT ${MAX_REPORT_ROWS + 1}`;

export function assertRowLimit(rows: unknown[]): void {
	if (rows.length > MAX_REPORT_ROWS) {
		throw new ReportInputError(
			`This report would have more than ${MAX_REPORT_ROWS.toLocaleString("en-US")} rows. Please narrow the date range.`,
		);
	}
}

/** "2026-11-01" → "11/01/2026" (legacy VB "mm/dd/yyyy"). */
export const usDate = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}`;

export const joinParts = (...parts: (string | null | undefined)[]) =>
	parts.filter((p): p is string => !!p && p.trim() !== "").join(", ");

export interface CountyHeader {
	/** "ClerkName, ClerkTitle" (legacy lblRegisterName). */
	registerLine: string;
	/** "CountyName, State" (legacy lblCounty). */
	countyLine: string;
}

interface CountyRow extends RowDataPacket {
	Name: string | null;
	State: string | null;
	ClerkName: string | null;
	ClerkTitle: string | null;
}

/** County info used in legacy report headers (NXT Counties, first row like CountyRepository.GetFirst). */
export async function getCountyHeader(conn: Connection): Promise<CountyHeader> {
	const [[county]] = await conn.query<CountyRow[]>(
		"SELECT Name, State, ClerkName, ClerkTitle FROM Counties ORDER BY Id LIMIT 1",
	);
	return {
		registerLine: joinParts(county?.ClerkName, county?.ClerkTitle),
		countyLine: joinParts(county?.Name, county?.State),
	};
}
