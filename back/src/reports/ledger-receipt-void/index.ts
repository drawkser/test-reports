/**
 * Voided Receipt Item Report (legacy RPT_LEDGER_RECEIPT_VOID, catalog id 35): Lists receipt items that were voided in a period (who, when, amount), an internal-control report.
 *
 * Legacy data: catalog procedure for report id 35 (run `CALL GetCCSReports();` to get its SPName).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_LEDGER_RECEIPT_VOID`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): report-catalog, legacy-procedures, item-void.
 * Check LedgerReportsEnabled.ReceiptVoid first: 0 means the county never used it.
 * Legacy source: rcvreceiptitem.IsVoid / VoidedDate / VoidedBy joined to rcvreceipt.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildLedgerReceiptVoidData } from './build';
import { renderLedgerReceiptVoidCsv } from './csv';
import { renderLedgerReceiptVoidPdf } from './pdf';
import { query } from './query';

export const ledgerReceiptVoidReport = defineReport({
	meta: {
		id: 'ledger-receipt-void',
		title: 'Voided Receipt Item Report',
		category: 'Receipts',
		description: 'Lists receipt items voided within a date range.',
		legacyName: 'Voided Receipt Item Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildLedgerReceiptVoidData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `ledger-receipt-void_${from}_${to}`,
	renderPdf: renderLedgerReceiptVoidPdf,
	renderCsv: renderLedgerReceiptVoidCsv,
});
