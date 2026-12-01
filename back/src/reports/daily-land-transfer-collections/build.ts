/**
 * Daily Land Transfer Collections: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerLandTransferCollReport.vb (Generate), which copies each item into a new recordset
 * with currency-formatted amounts and adds one totals line at the end.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { DateRangeParams } from '../shared/params';
import type { LandTransferItemRow } from './query';

/** One printed line. Every value is already formatted for display. */
export interface LandTransferLine {
	docNo: string;
	book: string;
	page: string;
	receiptNumber: string;
	landTransferFee: string;
	exciseTax: string;
}

export interface LandTransferData {
	header: ReportHeader;
	lines: LandTransferLine[];
	/** Column totals. Always computed; the layouts print them only when there are lines. */
	totals: { landTransferFee: string; exciseTax: string };
}

/** Legacy lblDateRange: "mm/dd/yyyy - mm/dd/yyyy". */
export function rangeLine({ from, to }: DateRangeParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** Legacy newRS.AddNew(DocNo, Book, Page, ReceiptNumber, Format(LandTransferFee, "currency"), Format(ExciseTax, "currency")). */
function toLine(row: LandTransferItemRow): LandTransferLine {
	return {
		docNo: row.DocNo ?? '',
		book: row.Book == null ? '' : String(row.Book),
		page: row.Page == null ? '' : String(row.Page),
		receiptNumber: row.ReceiptNumber ?? '',
		landTransferFee: formatCurrency(toUnits(row.LandTransferFee)),
		exciseTax: formatCurrency(toUnits(row.ExciseTax)),
	};
}

/** Legacy dblLandTransferFeeTotal / dblExciseTaxTotal (summed exactly here, not as Double). */
function columnTotals(rows: LandTransferItemRow[]): LandTransferData['totals'] {
	let landTransferFee = 0n;
	let exciseTax = 0n;
	for (const row of rows) {
		landTransferFee += toUnits(row.LandTransferFee);
		exciseTax += toUnits(row.ExciseTax);
	}
	return { landTransferFee: formatCurrency(landTransferFee), exciseTax: formatCurrency(exciseTax) };
}

export function buildLandTransferData(rows: LandTransferItemRow[], params: DateRangeParams, ctx: BuildContext): LandTransferData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		totals: columnTotals(rows),
	};
}
