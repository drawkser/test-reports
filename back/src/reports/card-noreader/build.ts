/**
 * Credit Card Report: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display and adds a totals line. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { CardNoreaderParams, CardNoreaderRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type CardNoreaderLine = {
	receiptDay: string;
	receiptNumber: string;
	receivedFrom: string;
	acct: string;
	amount: string;
};

export interface CardNoreaderData {
	header: ReportHeader;
	lines: CardNoreaderLine[];
	/** Totals line, or null when there are no lines. */
	totals: CardNoreaderLine | null;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: CardNoreaderParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: CardNoreaderRow): CardNoreaderLine {
	return {
		receiptDay: row.ReceiptDay ? usDate(row.ReceiptDay) : '',
		receiptNumber: row.ReceiptNumber ?? '',
		receivedFrom: row.ReceivedFrom ?? '',
		acct: row.Acct ?? '',
		amount: row.Amount == null ? '' : formatCurrency(toUnits(row.Amount)),
	};
}

/** Report totals, as a line (same keys). TODO(verify): the catalog's group/subtotal flags say which columns the legacy engine totalled. */
function totalsLine(rows: CardNoreaderRow[]): CardNoreaderLine {
	let amount = 0n;
	for (const row of rows) {
		amount += toUnits(row.Amount);
	}
	return {
		receiptDay: 'Total:',
		receiptNumber: '',
		receivedFrom: '',
		acct: '',
		amount: formatCurrency(amount),
	};
}

export function buildCardNoreaderData(rows: CardNoreaderRow[], params: CardNoreaderParams, ctx: BuildContext): CardNoreaderData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		totals: rows.length ? totalsLine(rows) : null,
	};
}
