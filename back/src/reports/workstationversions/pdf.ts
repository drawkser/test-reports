/**
 * Workstation Versions: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 68, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { WorkstationversionsData, WorkstationversionsLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof WorkstationversionsLine }> = [
	{ field: 'machineName', label: 'Machine', widthPct: 22 },
	{ field: 'stationDescription', label: 'Station', widthPct: 26 },
	{ field: 'versionNumber', label: 'Version', widthPct: 16 },
	{ field: 'loginTime', label: 'Last Login', widthPct: 18 },
	{ field: 'logoutTime', label: 'Last Logout', widthPct: 18 },
];

export function renderWorkstationversionsPdf({ header, lines }: WorkstationversionsData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: [...COLUMNS],
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'portrait', // TODO(layout): the catalog's PrintLayout
	});
}
