/**
 * Certified Copies: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display and adds a totals line. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { CertifiedCopiesParams, CertifiedCopiesRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type CertifiedCopiesLine = {
	receiptDay: string;
	receiptNumber: string;
	receivingCode: string;
	docType: string;
	pageCount: string;
	lineTotal: string;
};

export interface CertifiedCopiesData {
	header: ReportHeader;
	lines: CertifiedCopiesLine[];
	/** Totals line, or null when there are no lines. */
	totals: CertifiedCopiesLine | null;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: CertifiedCopiesParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: CertifiedCopiesRow): CertifiedCopiesLine {
	return {
		receiptDay: row.ReceiptDay ? usDate(row.ReceiptDay) : '',
		receiptNumber: row.ReceiptNumber ?? '',
		receivingCode: row.ReceivingCode ?? '',
		docType: row.DocType ?? '',
		pageCount: row.PageCount == null ? '' : String(row.PageCount),
		lineTotal: row.LineTotal == null ? '' : formatCurrency(toUnits(row.LineTotal)),
	};
}

/** Report totals, as a line (same keys). TODO(verify): the catalog's group/subtotal flags say which columns the legacy engine totalled. */
function totalsLine(rows: CertifiedCopiesRow[]): CertifiedCopiesLine {
	let pageCount = 0;
	let lineTotal = 0n;
	for (const row of rows) {
		pageCount += row.PageCount ?? 0;
		lineTotal += toUnits(row.LineTotal);
	}
	return {
		receiptDay: 'Total:',
		receiptNumber: '',
		receivingCode: '',
		docType: '',
		pageCount: String(pageCount),
		lineTotal: formatCurrency(lineTotal),
	};
}

export function buildCertifiedCopiesData(rows: CertifiedCopiesRow[], params: CertifiedCopiesParams, ctx: BuildContext): CertifiedCopiesData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		totals: rows.length ? totalsLine(rows) : null,
	};
}
