/**
 * TN Liens Report: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 63, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { LrtnLiensData, LrtnLiensLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof LrtnLiensLine }> = [
	{ field: 'recordDate', label: 'Record Date', widthPct: 10 },
	{ field: 'docNo', label: 'Doc No', widthPct: 10 },
	{ field: 'book', label: 'Book', widthPct: 7, align: 'right' },
	{ field: 'page', label: 'Page', widthPct: 7, align: 'right' },
	{ field: 'kind', label: 'Kind', widthPct: 10 },
	{ field: 'grantor', label: 'Grantor', widthPct: 22 },
	{ field: 'grantee', label: 'Grantee', widthPct: 22 },
	{ field: 'amount', label: 'Amount', widthPct: 12, align: 'right' },
];

export function renderLrtnLiensPdf({ header, lines, totals }: LrtnLiensData): Promise<Uint8Array> {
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
