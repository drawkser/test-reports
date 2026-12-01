/**
 * Pay In Credit Card: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display and adds a totals line. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import type { CountyHeader } from '../shared/county';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { PayinCardParams, PayinCardRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type PayinCardLine = {
	receiptDay: string;
	receiptNumber: string;
	receivedFrom: string;
	paymentType: string;
	amount: string;
};

export interface PayinCardData {
	header: ReportHeader;
	lines: PayinCardLine[];
	/** Totals line, or null when there are no lines. */
	totals: PayinCardLine | null;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: PayinCardParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/**
 * Legacy overrides the catalog title at runtime:
 *   String.Format("{0} COUNTY RECORDER'S OFFICE - Credit Card", m_CountyInfo.CountyName.ToUpper())
 * countyLine is "<Name>, <State>". TODO(verify): Counties.Name may already end in "County".
 */
function payInTitle(county: CountyHeader): string {
	const countyName = county.countyLine.split(',')[0].trim().toUpperCase();
	return `${countyName} COUNTY RECORDER'S OFFICE - Credit Card`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: PayinCardRow): PayinCardLine {
	return {
		receiptDay: row.ReceiptDay ? usDate(row.ReceiptDay) : '',
		receiptNumber: row.ReceiptNumber ?? '',
		receivedFrom: row.ReceivedFrom ?? '',
		paymentType: row.PaymentType ?? '',
		amount: row.Amount == null ? '' : formatCurrency(toUnits(row.Amount)),
	};
}

/** Report totals, as a line (same keys). TODO(verify): the catalog's group/subtotal flags say which columns the legacy engine totalled. */
function totalsLine(rows: PayinCardRow[]): PayinCardLine {
	let amount = 0n;
	for (const row of rows) {
		amount += toUnits(row.Amount);
	}
	return {
		receiptDay: 'Total:',
		receiptNumber: '',
		receivedFrom: '',
		paymentType: '',
		amount: formatCurrency(amount),
	};
}

export function buildPayinCardData(rows: PayinCardRow[], params: PayinCardParams, ctx: BuildContext): PayinCardData {
	return {
		header: reportHeader({ ...ctx, title: payInTitle(ctx.county) }, rangeLine(params)),
		lines: rows.map(toLine),
		totals: rows.length ? totalsLine(rows) : null,
	};
}
