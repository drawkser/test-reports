/**
 * Nelson Transfer Tax: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 70, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { NelsonxferData, NelsonxferLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof NelsonxferLine }> = [
	{ field: 'receiptDay', label: 'Receipt Date', widthPct: 10 },
	{ field: 'receiptNumber', label: 'Receipt #', widthPct: 11 },
	{ field: 'docNo', label: 'Doc No', widthPct: 12 },
	{ field: 'book', label: 'Book', widthPct: 7, align: 'right' },
	{ field: 'page', label: 'Page', widthPct: 7, align: 'right' },
	{ field: 'valuation', label: 'Valuation', widthPct: 17, align: 'right' },
	{ field: 'xferStamps', label: 'Transfer Tax', widthPct: 18, align: 'right' },
	{ field: 'landTransferFee', label: 'Transfer Fee', widthPct: 18, align: 'right' },
];

export function renderNelsonxferPdf({ header, lines, totals }: NelsonxferData): Promise<Uint8Array> {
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
