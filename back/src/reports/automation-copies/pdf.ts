/**
 * Copies Automation Fund: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 49, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { AutomationCopiesData, AutomationCopiesLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof AutomationCopiesLine }> = [
	{ field: 'receiptDay', label: 'Receipt Date', widthPct: 12 },
	{ field: 'receiptNumber', label: 'Receipt #', widthPct: 13 },
	{ field: 'receivingCode', label: 'Code', widthPct: 15 },
	{ field: 'pageCount', label: 'Pages', widthPct: 10, align: 'right' },
	{ field: 'lineTotal', label: 'Copy Fees', widthPct: 15, align: 'right' },
	{ field: 'automationFund', label: 'Automation Fund', widthPct: 15, align: 'right' },
];

export function renderAutomationCopiesPdf({ header, lines, totals }: AutomationCopiesData): Promise<Uint8Array> {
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
