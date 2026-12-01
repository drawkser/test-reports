/**
 * Count by Doc Type: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display and adds a totals line. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { CountByDocTypeParams, CountByDocTypeRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type CountByDocTypeLine = {
	docType: string;
	instrType: string;
	docCount: string;
};

export interface CountByDocTypeData {
	header: ReportHeader;
	lines: CountByDocTypeLine[];
	/** Totals line, or null when there are no lines. */
	totals: CountByDocTypeLine | null;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: CountByDocTypeParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: CountByDocTypeRow): CountByDocTypeLine {
	return {
		docType: row.DocType ?? '',
		instrType: row.InstrType ?? '',
		docCount: row.DocCount == null ? '' : String(row.DocCount),
	};
}

/** Report totals, as a line (same keys). TODO(verify): the catalog's group/subtotal flags say which columns the legacy engine totalled. */
function totalsLine(rows: CountByDocTypeRow[]): CountByDocTypeLine {
	let docCount = 0;
	for (const row of rows) {
		docCount += row.DocCount ?? 0;
	}
	return {
		docType: 'Total:',
		instrType: '',
		docCount: String(docCount),
	};
}

export function buildCountByDocTypeData(rows: CountByDocTypeRow[], params: CountByDocTypeParams, ctx: BuildContext): CountByDocTypeData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		totals: rows.length ? totalsLine(rows) : null,
	};
}
