/**
 * Certified Copies: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 52, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { CertifiedCopiesData, CertifiedCopiesLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof CertifiedCopiesLine }> = [
	{ field: 'receiptDay', label: 'Receipt Date', widthPct: 12 },
	{ field: 'receiptNumber', label: 'Receipt #', widthPct: 13 },
	{ field: 'receivingCode', label: 'Code', widthPct: 13 },
	{ field: 'docType', label: 'Doc Type', widthPct: 22 },
	{ field: 'pageCount', label: 'Pages', widthPct: 10, align: 'right' },
	{ field: 'lineTotal', label: 'Fee', widthPct: 15, align: 'right' },
];

export function renderCertifiedCopiesPdf({ header, lines, totals }: CertifiedCopiesData): Promise<Uint8Array> {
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
