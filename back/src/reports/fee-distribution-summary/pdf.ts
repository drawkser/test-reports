/**
 * DRAFT. PDF through the generic catalog table (legacy g_CCSReportRepository.ExecuteReport).
 * TODO(layout): labels, widths (%), alignment and grouping come from the second result set of
 * `CALL GetCCSReports();` for report id 25; orientation from its PrintLayout. The columns below are placeholders.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { FeeDistributionSummaryData } from './build';
import type { FeeDistributionSummaryRow } from './query';

export const COLUMNS: (GenericColumn & { field: keyof FeeDistributionSummaryRow })[] = [
	{ field: 'Col1', label: 'Fund', widthPct: 100 },
];

export function renderFeeDistributionSummaryPdf({ header, lines }: FeeDistributionSummaryData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: COLUMNS,
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape',
	});
}
