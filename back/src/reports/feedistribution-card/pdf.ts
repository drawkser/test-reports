/**
 * Fee Distribution Card Payments: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 65, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { FeedistributionCardData, FeedistributionCardLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof FeedistributionCardLine }> = [
	{ field: 'fee', label: 'Fee', widthPct: 60 },
	{ field: 'amount', label: 'Amount', widthPct: 40, align: 'right' },
];

export function renderFeedistributionCardPdf({ header, lines, totals }: FeedistributionCardData): Promise<Uint8Array> {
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
