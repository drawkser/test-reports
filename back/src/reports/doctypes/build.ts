/**
 * DRAFT. Document Types Listing: rows → printed lines. PURE: no I/O, no SQL, no PDF.
 * The legacy app printed the procedure rows as they came (generic engine), so this is a pass-through.
 * TODO(procedure): format values like the catalog column specs (currency, dates) and add the engine's group subtotals, once the procedure and its catalog columns are known.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import type { DoctypesParams, DoctypesRow } from './query';

/** One printed row: every column as a display-ready string. */
export type DoctypesLine = Record<keyof DoctypesRow, string>;

export interface DoctypesData {
	header: ReportHeader;
	lines: DoctypesLine[];
}

/** Line under the county header. TODO(layout): the generic engine's wording for this filter. */
export function rangeLine({ includeDecommissioned }: DoctypesParams): string {
	return includeDecommissioned === '1' ? 'Including decommissioned document types' : '';
}

function toLine(row: DoctypesRow): DoctypesLine {
	return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v == null ? '' : String(v)])) as DoctypesLine;
}

export function buildDoctypesData(rows: DoctypesRow[], params: DoctypesParams, ctx: BuildContext): DoctypesData {
	return { header: reportHeader(ctx, rangeLine(params)), lines: rows.map(toLine) };
}
