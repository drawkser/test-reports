import type { ParamDef } from '../types';
import { isIsoDate } from './dates';

/** Longest date range a report may cover (keeps queries and PDFs small). */
export const MAX_RANGE_DAYS = 366;

/** Most rows a single report may contain; larger requests must narrow their parameters. */
export const MAX_REPORT_ROWS = 10_000;

/** A problem with the request the user can fix (returned as HTTP 400 with this message). */
export class ReportInputError extends Error {}

/** Throws a user-facing error when a query returned more than MAX_REPORT_ROWS rows. */
export function assertRowLimit(rows: unknown[]): void {
	if (rows.length > MAX_REPORT_ROWS) {
		throw new ReportInputError(
			`This report would have more than ${MAX_REPORT_ROWS.toLocaleString('en-US')} rows. Please narrow the date range.`,
		);
	}
}

/** Validated "From / To" receipt date range, both "YYYY-MM-DD" and inclusive. */
export type DateRangeParams = { from: string; to: string };

/** Standard "From / To" receipt date range parameters (what the front shows as inputs). */
export const DATE_RANGE_PARAMS: ParamDef[] = [
	{ name: 'from', label: 'From', type: 'date', required: true, description: 'First receipt date (inclusive)' },
	{ name: 'to', label: 'To', type: 'date', required: true, description: 'Last receipt date (inclusive)' },
];

/** Validates a `{ from, to }` request body. Returns the clean params, or an error message for the user. */
export function parseDateRange(body: unknown): DateRangeParams | string {
	const { from, to } = (body ?? {}) as Record<string, unknown>;
	if (!isIsoDate(from) || !isIsoDate(to)) return '`from` and `to` must be dates in YYYY-MM-DD format';
	if (from > to) return '`from` must be on or before `to`';
	const days = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
	if (days > MAX_RANGE_DAYS) return `The date range can't be longer than ${MAX_RANGE_DAYS} days`;
	return { from, to };
}

// ── Optional filters shared by several legacy screens ('' = all) ─────────────────────────────────────────────

/** A trimmed text filter: '' when blank or not a string. */
export function optionalText(value: unknown): string {
	return typeof value === 'string' ? value.trim() : '';
}

/** A numeric id filter as a string of digits: '' when blank, null when it isn't a whole number. */
export function optionalId(value: unknown): string | null {
	if (value == null || value === '') return '';
	const s = String(value).trim();
	return /^\d+$/.test(s) ? s : null;
}

// TODO(params): legacy has an "All Stations / My Station" radio (My = the signed-in user's station id). A free
// text input until the session knows the user's station; then make it a select.
export const STATION_PARAM: ParamDef = {
	name: 'station',
	label: 'Station',
	type: 'text',
	required: false,
	description: 'Station id (blank = all stations)',
};

// TODO(params): legacy shows a receiver dropdown ("ALL RECEIVERS" + user names). A free text input until the
// front can list NXT users; then make it a select.
export const RECEIVER_PARAM: ParamDef = {
	name: 'receiver',
	label: 'Receiver',
	type: 'text',
	required: false,
	description: 'Receiver user name (blank = all receivers)',
};

export const STATION_RECEIVER_PARAMS: ParamDef[] = [STATION_PARAM, RECEIVER_PARAM];

// TODO(params): legacy Department / Location dropdowns show names; NXT stores only the ids (RcvReceipts.DepartmentId
// / LocationId) and has no lookup tables, so these stay numbers until one exists.
export const DEPARTMENT_LOCATION_PARAMS: ParamDef[] = [
	{ name: 'department', label: 'Department', type: 'number', required: false, description: 'Department id (blank = all)' },
	{ name: 'location', label: 'Location', type: 'number', required: false, description: 'Location id (blank = all)' },
];

/** Date range + optional station and receiver ('' = all). */
export type StationReceiverParams = DateRangeParams & { station: string; receiver: string };

/** Optional department and location ids ('' = all). */
export type DepartmentLocationFilter = { department: string; location: string };

/** Validates `{ from, to, station?, receiver? }`. Non-string station/receiver count as blank. */
export function parseStationReceiverParams(body: unknown): StationReceiverParams | string {
	const range = parseDateRange(body);
	if (typeof range === 'string') return range;
	const { station, receiver } = (body ?? {}) as Record<string, unknown>;
	return { ...range, station: optionalText(station), receiver: optionalText(receiver) };
}

/** Validates the optional `department` / `location` ids of a request body. */
export function parseDepartmentLocation(body: unknown): DepartmentLocationFilter | string {
	const { department, location } = (body ?? {}) as Record<string, unknown>;
	const dept = optionalId(department);
	const loc = optionalId(location);
	if (dept === null || loc === null) return '`department` and `location` must be whole numbers';
	return { department: dept, location: loc };
}
