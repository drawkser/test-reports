/**
 * All Changes: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 58, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { AllchangesData, AllchangesLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof AllchangesLine }> = [
	{ field: 'changeDate', label: 'Change Date', widthPct: 12 },
	{ field: 'source', label: 'Source', widthPct: 9 },
	{ field: 'recordKey', label: 'Doc / Receipt', widthPct: 12 },
	{ field: 'userName', label: 'User', widthPct: 11 },
	{ field: 'fieldChanged', label: 'Field', widthPct: 14 },
	{ field: 'originalValue', label: 'Original Value', widthPct: 21 },
	{ field: 'newValue', label: 'New Value', widthPct: 21 },
];

export function renderAllchangesPdf({ header, lines }: AllchangesData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: [...COLUMNS],
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape', // TODO(layout): the catalog's PrintLayout
	});
}
