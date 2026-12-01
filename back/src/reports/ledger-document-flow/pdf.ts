/**
 * DRAFT. PDF through the generic catalog table (legacy g_CCSReportRepository.ExecuteReport).
 * TODO(layout): labels, widths (%), alignment and grouping come from the second result set of
 * `CALL GetCCSReports();` for report id 29; orientation from its PrintLayout. The columns below are placeholders.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { LedgerDocumentFlowData } from './build';
import type { LedgerDocumentFlowRow } from './query';

export const COLUMNS: (GenericColumn & { field: keyof LedgerDocumentFlowRow })[] = [
	{ field: 'Col1', label: 'Stage', widthPct: 25, align: 'right' },
	{ field: 'Col2', label: 'Documents', widthPct: 75, align: 'center' },
];

export function renderLedgerDocumentFlowPdf({ header, lines }: LedgerDocumentFlowData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: COLUMNS,
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape',
	});
}
