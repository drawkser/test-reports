/**
 * Receipt Audit Report (legacy RPT_LEDGER_RECEIPT_AUDIT, catalog id 30): Lists every change made to receipts after they were saved (field, old value, new value, who, when, why), grouped by receipt; an internal-control report.
 *
 * Legacy data: catalog procedure for report id 30 (run `CALL GetCCSReports();` to get its SPName).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_LEDGER_RECEIPT_AUDIT`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): report-catalog, legacy-procedures, receipt-audit-fields.
 * Legacy rows are field-level RcvAudit rows (field, old value, new value, who, when, why) written by CDALReceipt.vb.
 *
 * TODO(params): legacy picks catalog id 53 (RPT_LEDGER_RECEIPT_AUDIT_DEPT) when the workstation has a department, adding inDeptId and inLocId after ToDate, and id 54 (RPT_LEDGER_RECEIPT_AUDIT_WITNESS) when feature RequireLedgerWitness is on. Only the plain id 30 call is ported.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildLedgerReceiptAuditData } from './build';
import { renderLedgerReceiptAuditCsv } from './csv';
import { renderLedgerReceiptAuditPdf } from './pdf';
import { query } from './query';

export const ledgerReceiptAuditReport = defineReport({
	meta: {
		id: 'ledger-receipt-audit',
		title: 'Receipt Audit Report',
		category: 'Receipts',
		description: 'Field-level audit trail of receipt edits (who/when/what changed) for a date range.',
		legacyName: 'Receipt Audit Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildLedgerReceiptAuditData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `ledger-receipt-audit_${from}_${to}`,
	renderPdf: renderLedgerReceiptAuditPdf,
	renderCsv: renderLedgerReceiptAuditCsv,
});
