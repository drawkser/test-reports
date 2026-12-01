/**
 * DRAFT. PDF through the generic catalog table (legacy g_CCSReportRepository.ExecuteReport).
 * TODO(layout): labels, widths (%), alignment and grouping come from the second result set of
 * `CALL GetCCSReports();` for report id 44; orientation from its PrintLayout. The columns below are placeholders.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { VitalRecordRecordedCountData } from './build';
import type { VitalRecordRecordedCountRow } from './query';

export const COLUMNS: (GenericColumn & { field: keyof VitalRecordRecordedCountRow })[] = [
	{ field: 'VitalType', label: 'Vital Type', widthPct: 40 },
	{ field: 'Col1', label: 'Count', widthPct: 100 },
];

export function renderVitalRecordRecordedCountPdf({ header, lines }: VitalRecordRecordedCountData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: COLUMNS,
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape',
	});
}
