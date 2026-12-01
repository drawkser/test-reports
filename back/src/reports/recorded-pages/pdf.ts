/**
 * DRAFT. PDF through the generic catalog table (legacy g_CCSReportRepository.ExecuteReport).
 * TODO(layout): labels, widths (%), alignment and grouping come from the second result set of
 * `CALL GetCCSReports();` for report id 42; orientation from its PrintLayout. The columns below are placeholders.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { RecordedPagesData } from './build';
import type { RecordedPagesRow } from './query';

export const COLUMNS: (GenericColumn & { field: keyof RecordedPagesRow })[] = [
	{ field: 'Col1', label: 'Book', widthPct: 100 },
];

export function renderRecordedPagesPdf({ header, lines }: RecordedPagesData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: COLUMNS,
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape',
	});
}
