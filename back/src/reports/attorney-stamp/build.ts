/**
 * DRAFT. Attorney Stamp Report: rows → printed lines. PURE: no I/O, no SQL, no PDF.
 * The legacy app printed the procedure rows as they came (generic engine), so this is a pass-through.
 * TODO(procedure): format values like the catalog column specs (currency, dates) and add the engine's group subtotals, once the procedure and its catalog columns are known.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { AttorneyStampParams, AttorneyStampRow } from './query';

/** One printed row: every column as a display-ready string. */
export type AttorneyStampLine = Record<keyof AttorneyStampRow, string>;

export interface AttorneyStampData {
	header: ReportHeader;
	lines: AttorneyStampLine[];
}

/** Date line under the county header. TODO(layout): the generic engine's wording and separator. */
export function rangeLine({ from, to }: AttorneyStampParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

function toLine(row: AttorneyStampRow): AttorneyStampLine {
	return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v == null ? '' : String(v)])) as AttorneyStampLine;
}

export function buildAttorneyStampData(rows: AttorneyStampRow[], params: AttorneyStampParams, ctx: BuildContext): AttorneyStampData {
	return { header: reportHeader(ctx, rangeLine(params)), lines: rows.map(toLine) };
}
