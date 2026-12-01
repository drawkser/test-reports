/**
 * DRAFT. Credit Card Activity: rows → printed lines. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerCreditCardReport.vb manipulateData(): rows in procedure order, a "<day> Total:" line
 * (between blank lines) whenever ProcessDate changes, and a "Report Total:" at the end.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { CreditCardParams, CreditCardRow } from './query';

/** One record of the legacy recordset (ADRLedgerCreditCards fields). Spacer and total records set only some fields. */
export interface CreditCardLine {
	receiptNumber?: string;
	from?: string;
	transactionDate?: string;
	bankTransferReference?: string;
	amount?: string;
	totalLabel?: string;
	totalAmount?: string;
	reportTotalLabel?: string;
	reportTotalAmount?: string;
}

export interface CreditCardData {
	header: ReportHeader;
	lines: CreditCardLine[];
	transactionCount: number;
	reportTotal: string;
}

/** Legacy lblRange: "mm/dd/yyyy to mm/dd/yyyy". */
export function rangeLine({ from, to }: CreditCardParams): string {
	return `${usDate(from)} to ${usDate(to)}`;
}

/**
 * VB6.Format(x, "mm/dd/yyyy hh:mm:ss"). In VB6 "hh" is a 24-hour clock when no AM/PM is given.
 * TODO(verify): the raw type/format of "Transaction Date" once the procedure is known.
 */
function transactionDate(value: string | null): string {
	if (!value) return '';
	return `${usDate(value.slice(0, 10))} ${value.slice(11, 19)}`.trim();
}

export function buildCreditCardData(rows: CreditCardRow[], params: CreditCardParams, ctx: BuildContext): CreditCardData {
	const header = reportHeader(ctx, rangeLine(params));
	// If dt.Rows.Count() = 0: "No records found." in the From column, no totals.
	if (!rows.length) return { header, lines: [{ from: 'No records found.' }], transactionCount: 0, reportTotal: formatCurrency(0n) };

	const lines: CreditCardLine[] = [];
	let daily = 0n;
	let report = 0n;
	let lastDate = '';
	// Legacy prints (and resets) a daily total only when it is > 0, so a zero/negative day carries over.
	const dailyTotal = () => lines.push({}, { totalLabel: `${usDate(lastDate)} Total:`, totalAmount: formatCurrency(daily) }, {});

	for (const row of rows) {
		const processDate = row.ProcessDate ?? '';
		// If Len(strLastDate) > 0 And strLastDate <> row("ProcessDate") And dblDailyTotal > 0
		if (lastDate && processDate !== lastDate && daily > 0n) {
			dailyTotal();
			daily = 0n;
		}
		lastDate = processDate;
		lines.push({
			receiptNumber: row.ReceiptNumber ?? '',
			from: row.Origin ?? '',
			transactionDate: transactionDate(row['Transaction Date']),
			bankTransferReference: row['Bank Transfer Reference'] ?? '',
			amount: formatCurrency(toUnits(row.Amount)),
		});
		daily += toUnits(row.Amount);
		report += toUnits(row.Amount);
	}
	if (daily > 0n) dailyTotal();
	lines.push({}, { reportTotalLabel: 'Report Total:', reportTotalAmount: formatCurrency(report) });

	return { header, lines, transactionCount: rows.length, reportTotal: formatCurrency(report) };
}
