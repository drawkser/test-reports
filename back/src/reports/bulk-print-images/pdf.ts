/**
 * Bulk Print Image List: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 46, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { BulkPrintImagesData, BulkPrintImagesLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof BulkPrintImagesLine }> = [
	{ field: 'recordDate', label: 'Record Date', widthPct: 12 },
	{ field: 'bookType', label: 'Book Type', widthPct: 14 },
	{ field: 'book', label: 'Book', widthPct: 9, align: 'right' },
	{ field: 'page', label: 'Page', widthPct: 9, align: 'right' },
	{ field: 'kind', label: 'Kind', widthPct: 18 },
	{ field: 'docNo', label: 'Doc No', widthPct: 18 },
	{ field: 'pageCount', label: 'Pages', widthPct: 10, align: 'right' },
];

export function renderBulkPrintImagesPdf({ header, lines, totals }: BulkPrintImagesData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: [...COLUMNS],
		rows: lines,
		totals: totals ?? undefined,
		printedAt: header.printedAt,
		orientation: 'landscape', // TODO(layout): the catalog's PrintLayout
	});
}
