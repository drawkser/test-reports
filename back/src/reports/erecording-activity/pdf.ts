/**
 * DRAFT. PDF through the generic catalog table (legacy g_CCSReportRepository.ExecuteReport).
 * TODO(layout): labels, widths (%), alignment and grouping come from the second result set of
 * `CALL GetCCSReports();` for report id 31; orientation from its PrintLayout. The columns below are placeholders.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { ErecordingActivityData } from './build';
import type { ErecordingActivityRow } from './query';

export const COLUMNS: (GenericColumn & { field: keyof ErecordingActivityRow })[] = [
	{ field: 'Col1', label: 'Package', widthPct: 100 },
];

export function renderErecordingActivityPdf({ header, lines }: ErecordingActivityData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: COLUMNS,
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape',
	});
}
