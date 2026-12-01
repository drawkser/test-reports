/**
 * Rejection Report: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { RejectionsParams, RejectionsRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type RejectionsLine = {
	rejectionDate: string;
	source: string;
	reference: string;
	submitter: string;
	rejectedBy: string;
	reasons: string;
};

export interface RejectionsData {
	header: ReportHeader;
	lines: RejectionsLine[];
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: RejectionsParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: RejectionsRow): RejectionsLine {
	return {
		rejectionDate: row.RejectionDate ? usDate(row.RejectionDate) : '',
		source: row.Source ?? '',
		reference: row.Reference ?? '',
		submitter: row.Submitter ?? '',
		rejectedBy: row.RejectedBy ?? '',
		reasons: row.Reasons ?? '',
	};
}

export function buildRejectionsData(rows: RejectionsRow[], params: RejectionsParams, ctx: BuildContext): RejectionsData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
	};
}
