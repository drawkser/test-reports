/**
 * Additional Index Amount: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 47, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { IndexAmountData, IndexAmountLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof IndexAmountLine }> = [
	{ field: 'recordDate', label: 'Record Date', widthPct: 11 },
	{ field: 'docNo', label: 'Doc No', widthPct: 13 },
	{ field: 'kind', label: 'Kind', widthPct: 18 },
	{ field: 'book', label: 'Book', widthPct: 8, align: 'right' },
	{ field: 'page', label: 'Page', widthPct: 8, align: 'right' },
	{ field: 'amount', label: 'Amount', widthPct: 14, align: 'right' },
	{ field: 'consideration', label: 'Consideration', widthPct: 14, align: 'right' },
	{ field: 'recordedAmount', label: 'Recorded Amount', widthPct: 14, align: 'right' },
];

export function renderIndexAmountPdf({ header, lines, totals }: IndexAmountData): Promise<Uint8Array> {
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
