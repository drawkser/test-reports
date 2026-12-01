/**
 * DRAFT. PDF through the generic catalog table (legacy g_CCSReportRepository.ExecuteReport).
 * TODO(layout): labels, widths (%), alignment and grouping come from the second result set of
 * `CALL GetCCSReports();` for report id 35; orientation from its PrintLayout. The columns below are placeholders.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { LedgerReceiptVoidData } from './build';
import type { LedgerReceiptVoidRow } from './query';

export const COLUMNS: (GenericColumn & { field: keyof LedgerReceiptVoidRow })[] = [
	{ field: 'Col1', label: 'Voided Item', widthPct: 100 },
];

export function renderLedgerReceiptVoidPdf({ header, lines }: LedgerReceiptVoidData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: COLUMNS,
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape',
	});
}
