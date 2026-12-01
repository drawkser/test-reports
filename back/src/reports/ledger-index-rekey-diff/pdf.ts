/**
 * DRAFT. PDF through the generic catalog table (legacy g_CCSReportRepository.ExecuteReport).
 * TODO(layout): labels, widths (%), alignment and grouping come from the second result set of
 * `CALL GetCCSReports();` for report id 28; orientation from its PrintLayout. The columns below are placeholders.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { LedgerIndexRekeyDiffData } from './build';
import type { LedgerIndexRekeyDiffRow } from './query';

export const COLUMNS: (GenericColumn & { field: keyof LedgerIndexRekeyDiffRow })[] = [
	{ field: 'DocNo', label: 'Doc No', widthPct: 15 },
	{ field: 'Col1', label: 'Difference', widthPct: 100 },
];

export function renderLedgerIndexRekeyDiffPdf({ header, lines }: LedgerIndexRekeyDiffData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: COLUMNS,
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape',
	});
}
