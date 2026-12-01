/**
 * Assessor Activity: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 51, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { AssessorActivityData, AssessorActivityLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof AssessorActivityLine }> = [
	{ field: 'recordDate', label: 'Record Date', widthPct: 8 },
	{ field: 'docNo', label: 'Doc No', widthPct: 8 },
	{ field: 'book', label: 'Book', widthPct: 5, align: 'right' },
	{ field: 'page', label: 'Page', widthPct: 5, align: 'right' },
	{ field: 'kind', label: 'Kind', widthPct: 8 },
	{ field: 'grantor', label: 'Grantor', widthPct: 15 },
	{ field: 'grantee', label: 'Grantee', widthPct: 15 },
	{ field: 'parcel', label: 'Parcel', widthPct: 9 },
	{ field: 'map', label: 'Map', widthPct: 6 },
	{ field: 'district', label: 'District', widthPct: 6 },
	{ field: 'consideration', label: 'Consideration', widthPct: 8, align: 'right' },
	{ field: 'xferStamps', label: 'Excise Tax', widthPct: 7, align: 'right' },
];

export function renderAssessorActivityPdf({ header, lines, totals }: AssessorActivityData): Promise<Uint8Array> {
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
