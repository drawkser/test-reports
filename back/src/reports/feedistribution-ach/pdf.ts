/**
 * Fee Distribution ACH Payments: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 66, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { FeedistributionAchData, FeedistributionAchLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof FeedistributionAchLine }> = [
	{ field: 'fee', label: 'Fee', widthPct: 60 },
	{ field: 'amount', label: 'Amount', widthPct: 40, align: 'right' },
];

export function renderFeedistributionAchPdf({ header, lines, totals }: FeedistributionAchData): Promise<Uint8Array> {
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
