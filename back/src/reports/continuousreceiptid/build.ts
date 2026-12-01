/**
 * Continuous Receipt ID: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display and adds a totals line. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { ContinuousreceiptidParams, ContinuousreceiptidRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type ContinuousreceiptidLine = {
	receiptNumber: string;
	receiptDay: string;
	receiverName: string;
	total: string;
	note: string;
};

export interface ContinuousreceiptidData {
	header: ReportHeader;
	lines: ContinuousreceiptidLine[];
	/** Totals line, or null when there are no lines. */
	totals: ContinuousreceiptidLine | null;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: ContinuousreceiptidParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: ContinuousreceiptidRow): ContinuousreceiptidLine {
	return {
		receiptNumber: row.ReceiptNumber ?? '',
		receiptDay: row.ReceiptDay ? usDate(row.ReceiptDay) : '',
		receiverName: row.ReceiverName ?? '',
		total: row.Total == null ? '' : formatCurrency(toUnits(row.Total)),
		note: row.Note ?? '',
	};
}

/** Report totals, as a line (same keys). TODO(verify): the catalog's group/subtotal flags say which columns the legacy engine totalled. */
function totalsLine(rows: ContinuousreceiptidRow[]): ContinuousreceiptidLine {
	let total = 0n;
	for (const row of rows) {
		total += toUnits(row.Total);
	}
	return {
		receiptNumber: 'Total:',
		receiptDay: '',
		receiverName: '',
		total: formatCurrency(total),
		note: '',
	};
}

export function buildContinuousreceiptidData(rows: ContinuousreceiptidRow[], params: ContinuousreceiptidParams, ctx: BuildContext): ContinuousreceiptidData {
	// TODO(procedure): if the procedure flags missing receipt numbers (e.g. "Missing 1234-1236"), add that
	// here or with LAG() in query.sql (see the sketch).
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		totals: rows.length ? totalsLine(rows) : null,
	};
}
