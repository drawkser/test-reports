/**
 * Continuous Receipt ID: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 67, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { ContinuousreceiptidData, ContinuousreceiptidLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof ContinuousreceiptidLine }> = [
	{ field: 'receiptNumber', label: 'Receipt #', widthPct: 18 },
	{ field: 'receiptDay', label: 'Receipt Date', widthPct: 16 },
	{ field: 'receiverName', label: 'Receiver', widthPct: 26 },
	{ field: 'total', label: 'Total', widthPct: 20, align: 'right' },
	{ field: 'note', label: 'Note', widthPct: 20 },
];

export function renderContinuousreceiptidPdf({ header, lines, totals }: ContinuousreceiptidData): Promise<Uint8Array> {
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
