/**
 * Pay In Credit Card: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 57, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { PayinCardData, PayinCardLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof PayinCardLine }> = [
	{ field: 'receiptDay', label: 'Receipt Date', widthPct: 12 },
	{ field: 'receiptNumber', label: 'Receipt #', widthPct: 12 },
	{ field: 'receivedFrom', label: 'Received From', widthPct: 36 },
	{ field: 'paymentType', label: 'Payment', widthPct: 14 },
	{ field: 'amount', label: 'Amount', widthPct: 14, align: 'right' },
];

export function renderPayinCardPdf({ header, lines, totals }: PayinCardData): Promise<Uint8Array> {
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
