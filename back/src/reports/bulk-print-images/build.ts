/**
 * Bulk Print Image List: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display and adds a totals line. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { BulkPrintImagesParams, BulkPrintImagesRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type BulkPrintImagesLine = {
	recordDate: string;
	bookType: string;
	book: string;
	page: string;
	kind: string;
	docNo: string;
	pageCount: string;
};

export interface BulkPrintImagesData {
	header: ReportHeader;
	lines: BulkPrintImagesLine[];
	/** Totals line, or null when there are no lines. */
	totals: BulkPrintImagesLine | null;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: BulkPrintImagesParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: BulkPrintImagesRow): BulkPrintImagesLine {
	return {
		recordDate: row.RecordDate ? usDate(row.RecordDate) : '',
		bookType: row.BookType ?? '',
		book: row.Book == null ? '' : String(row.Book),
		page: row.Page == null ? '' : String(row.Page),
		kind: row.Kind ?? '',
		docNo: row.DocNo ?? '',
		pageCount: row.PageCount == null ? '' : String(row.PageCount),
	};
}

/** Report totals, as a line (same keys). TODO(verify): the catalog's group/subtotal flags say which columns the legacy engine totalled. */
function totalsLine(rows: BulkPrintImagesRow[]): BulkPrintImagesLine {
	let pageCount = 0;
	for (const row of rows) {
		pageCount += row.PageCount ?? 0;
	}
	return {
		recordDate: 'Total:',
		bookType: '',
		book: '',
		page: '',
		kind: '',
		docNo: '',
		pageCount: String(pageCount),
	};
}

export function buildBulkPrintImagesData(rows: BulkPrintImagesRow[], params: BulkPrintImagesParams, ctx: BuildContext): BulkPrintImagesData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		totals: rows.length ? totalsLine(rows) : null,
	};
}
