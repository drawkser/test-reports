/**
 * DRAFT. Refund Report: rows → printed lines. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerRefundReport.vb manipulateData(): one line per row, money as currency, no totals.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { DateRangeParams } from '../shared/params';
import type { RefundRow } from './query';

/** One record of the legacy recordset (ADRRefundReport fields). */
export interface RefundLine {
	receiptNumber: string;
	sendTo: string;
	address: string;
	refundAmount: string;
	paymentType: string;
	receiptTotal: string;
}

export interface RefundData {
	header: ReportHeader;
	lines: RefundLine[];
	/** Legacy prints "No records found." in the Receipt Number column instead of lines. */
	noRecords: boolean;
}

/** Legacy lblRange: "mm/dd/yyyy to mm/dd/yyyy". */
export function rangeLine({ from, to }: DateRangeParams): string {
	return `${usDate(from)} to ${usDate(to)}`;
}

/** newRS.AddNew ... VB6.Format(dr("Refund"), "Currency") ... VB6.Format(dr("ReceiptTotal"), "currency") */
function toLine(row: RefundRow): RefundLine {
	return {
		receiptNumber: row.ReceiptNumber ?? '',
		sendTo: row.RefundName ?? '',
		address: row.refundAddress ?? '',
		refundAmount: formatCurrency(toUnits(row.Refund)),
		paymentType: row.paymenttype ?? '',
		receiptTotal: formatCurrency(toUnits(row.ReceiptTotal)),
	};
}

export function buildRefundData(rows: RefundRow[], params: DateRangeParams, ctx: BuildContext): RefundData {
	return { header: reportHeader(ctx, rangeLine(params)), lines: rows.map(toLine), noRecords: !rows.length };
}
