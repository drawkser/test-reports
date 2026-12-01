/**
 * Nelson Doc Storage: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 69, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { NelsondocstorageData, NelsondocstorageLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof NelsondocstorageLine }> = [
	{ field: 'receiptDay', label: 'Receipt Date', widthPct: 14 },
	{ field: 'receiptNumber', label: 'Receipt #', widthPct: 16 },
	{ field: 'docNo', label: 'Doc No', widthPct: 18 },
	{ field: 'docType', label: 'Doc Type', widthPct: 28 },
	{ field: 'docStorageFee', label: 'Storage Fee', widthPct: 24, align: 'right' },
];

export function renderNelsondocstoragePdf({ header, lines, totals }: NelsondocstorageData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: [...COLUMNS],
		rows: lines,
		totals: totals ?? undefined,
		printedAt: header.printedAt,
		orientation: 'portrait', // TODO(layout): the catalog's PrintLayout
	});
}
