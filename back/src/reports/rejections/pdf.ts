/**
 * Rejection Report: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 60, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { RejectionsData, RejectionsLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof RejectionsLine }> = [
	{ field: 'rejectionDate', label: 'Date', widthPct: 10 },
	{ field: 'source', label: 'Source', widthPct: 10 },
	{ field: 'reference', label: 'Letter / Package', widthPct: 13 },
	{ field: 'submitter', label: 'From', widthPct: 22 },
	{ field: 'rejectedBy', label: 'Rejected By', widthPct: 13 },
	{ field: 'reasons', label: 'Reasons', widthPct: 32 },
];

export function renderRejectionsPdf({ header, lines }: RejectionsData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: [...COLUMNS],
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape', // TODO(layout): the catalog's PrintLayout
	});
}
