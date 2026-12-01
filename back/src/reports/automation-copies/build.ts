/**
 * Copies Automation Fund: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display and adds a totals line. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { AutomationCopiesParams, AutomationCopiesRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type AutomationCopiesLine = {
	receiptDay: string;
	receiptNumber: string;
	receivingCode: string;
	pageCount: string;
	lineTotal: string;
	automationFund: string;
};

export interface AutomationCopiesData {
	header: ReportHeader;
	lines: AutomationCopiesLine[];
	/** Totals line, or null when there are no lines. */
	totals: AutomationCopiesLine | null;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: AutomationCopiesParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: AutomationCopiesRow): AutomationCopiesLine {
	return {
		receiptDay: row.ReceiptDay ? usDate(row.ReceiptDay) : '',
		receiptNumber: row.ReceiptNumber ?? '',
		receivingCode: row.ReceivingCode ?? '',
		pageCount: row.PageCount == null ? '' : String(row.PageCount),
		lineTotal: row.LineTotal == null ? '' : formatCurrency(toUnits(row.LineTotal)),
		automationFund: row.AutomationFund == null ? '' : formatCurrency(toUnits(row.AutomationFund)),
	};
}

/** Report totals, as a line (same keys). TODO(verify): the catalog's group/subtotal flags say which columns the legacy engine totalled. */
function totalsLine(rows: AutomationCopiesRow[]): AutomationCopiesLine {
	let pageCount = 0;
	let lineTotal = 0n;
	let automationFund = 0n;
	for (const row of rows) {
		pageCount += row.PageCount ?? 0;
		lineTotal += toUnits(row.LineTotal);
		automationFund += toUnits(row.AutomationFund);
	}
	return {
		receiptDay: 'Total:',
		receiptNumber: '',
		receivingCode: '',
		pageCount: String(pageCount),
		lineTotal: formatCurrency(lineTotal),
		automationFund: formatCurrency(automationFund),
	};
}

export function buildAutomationCopiesData(rows: AutomationCopiesRow[], params: AutomationCopiesParams, ctx: BuildContext): AutomationCopiesData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		totals: rows.length ? totalsLine(rows) : null,
	};
}
