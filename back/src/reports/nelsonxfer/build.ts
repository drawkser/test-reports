/**
 * Nelson Transfer Tax: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display and adds a totals line. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { NelsonxferParams, NelsonxferRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type NelsonxferLine = {
	receiptDay: string;
	receiptNumber: string;
	docNo: string;
	book: string;
	page: string;
	valuation: string;
	xferStamps: string;
	landTransferFee: string;
};

export interface NelsonxferData {
	header: ReportHeader;
	lines: NelsonxferLine[];
	/** Totals line, or null when there are no lines. */
	totals: NelsonxferLine | null;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: NelsonxferParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: NelsonxferRow): NelsonxferLine {
	return {
		receiptDay: row.ReceiptDay ? usDate(row.ReceiptDay) : '',
		receiptNumber: row.ReceiptNumber ?? '',
		docNo: row.DocNo ?? '',
		book: row.Book == null ? '' : String(row.Book),
		page: row.Page == null ? '' : String(row.Page),
		valuation: row.Valuation == null ? '' : formatCurrency(toUnits(row.Valuation)),
		xferStamps: row.XferStamps == null ? '' : formatCurrency(toUnits(row.XferStamps)),
		landTransferFee: row.LandTransferFee == null ? '' : formatCurrency(toUnits(row.LandTransferFee)),
	};
}

/** Report totals, as a line (same keys). TODO(verify): the catalog's group/subtotal flags say which columns the legacy engine totalled. */
function totalsLine(rows: NelsonxferRow[]): NelsonxferLine {
	let valuation = 0n;
	let xferStamps = 0n;
	let landTransferFee = 0n;
	for (const row of rows) {
		valuation += toUnits(row.Valuation);
		xferStamps += toUnits(row.XferStamps);
		landTransferFee += toUnits(row.LandTransferFee);
	}
	return {
		receiptDay: 'Total:',
		receiptNumber: '',
		docNo: '',
		book: '',
		page: '',
		valuation: formatCurrency(valuation),
		xferStamps: formatCurrency(xferStamps),
		landTransferFee: formatCurrency(landTransferFee),
	};
}

export function buildNelsonxferData(rows: NelsonxferRow[], params: NelsonxferParams, ctx: BuildContext): NelsonxferData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		totals: rows.length ? totalsLine(rows) : null,
	};
}
