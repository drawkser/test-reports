/**
 * Count by Doc Type: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 50, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { CountByDocTypeData, CountByDocTypeLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof CountByDocTypeLine }> = [
	{ field: 'docType', label: 'Doc Type', widthPct: 25 },
	{ field: 'instrType', label: 'Description', widthPct: 55 },
	{ field: 'docCount', label: 'Count', widthPct: 20, align: 'right' },
];

export function renderCountByDocTypePdf({ header, lines, totals }: CountByDocTypeData): Promise<Uint8Array> {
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
