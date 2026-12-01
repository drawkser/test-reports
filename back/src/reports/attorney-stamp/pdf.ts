/**
 * DRAFT. PDF through the generic catalog table (legacy g_CCSReportRepository.ExecuteReport).
 * TODO(layout): labels, widths (%), alignment and grouping come from the second result set of
 * `CALL GetCCSReports();` for report id 45; orientation from its PrintLayout. The columns below are placeholders.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { AttorneyStampData } from './build';
import type { AttorneyStampRow } from './query';

export const COLUMNS: (GenericColumn & { field: keyof AttorneyStampRow })[] = [
	{ field: 'DocNo', label: 'Doc No', widthPct: 20 },
	{ field: 'Col1', label: 'Document', widthPct: 100 },
];

export function renderAttorneyStampPdf({ header, lines }: AttorneyStampData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: COLUMNS,
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape',
	});
}
