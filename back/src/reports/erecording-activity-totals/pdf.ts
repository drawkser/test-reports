/**
 * DRAFT. PDF through the generic catalog table (legacy g_CCSReportRepository.ExecuteReport).
 * TODO(layout): labels, widths (%), alignment and grouping come from the second result set of
 * `CALL GetCCSReports();` for report id 33; orientation from its PrintLayout. The columns below are placeholders.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { ErecordingActivityTotalsData } from './build';
import type { ErecordingActivityTotalsRow } from './query';

export const COLUMNS: (GenericColumn & { field: keyof ErecordingActivityTotalsRow })[] = [
	{ field: 'Col1', label: 'Total', widthPct: 100 },
];

export function renderErecordingActivityTotalsPdf({ header, lines }: ErecordingActivityTotalsData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: COLUMNS,
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape',
	});
}
