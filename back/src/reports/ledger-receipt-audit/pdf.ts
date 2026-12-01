/**
 * DRAFT. PDF through the generic catalog table (legacy g_CCSReportRepository.ExecuteReport).
 * TODO(layout): labels, widths (%), alignment and grouping come from the second result set of
 * `CALL GetCCSReports();` for report id 30; orientation from its PrintLayout. The columns below are placeholders.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { LedgerReceiptAuditData } from './build';
import type { LedgerReceiptAuditRow } from './query';

export const COLUMNS: (GenericColumn & { field: keyof LedgerReceiptAuditRow })[] = [
	{ field: 'ReceiptNumber', label: 'Receipt Number', widthPct: 15 },
	{ field: 'Col1', label: 'Change', widthPct: 100 },
];

export function renderLedgerReceiptAuditPdf({ header, lines }: LedgerReceiptAuditData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: COLUMNS,
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape',
	});
}
