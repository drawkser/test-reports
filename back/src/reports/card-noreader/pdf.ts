/**
 * Credit Card Report: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 59, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { CardNoreaderData, CardNoreaderLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof CardNoreaderLine }> = [
	{ field: 'receiptDay', label: 'Receipt Date', widthPct: 13 },
	{ field: 'receiptNumber', label: 'Receipt #', widthPct: 13 },
	{ field: 'receivedFrom', label: 'Received From', widthPct: 34 },
	{ field: 'acct', label: 'Account', widthPct: 22 },
	{ field: 'amount', label: 'Amount', widthPct: 18, align: 'right' },
];

export function renderCardNoreaderPdf({ header, lines, totals }: CardNoreaderData): Promise<Uint8Array> {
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
