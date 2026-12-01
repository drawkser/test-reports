/**
 * Receipt Audit Report - Witness (legacy RPT_LEDGER_RECEIPT_AUDIT_WITNESS, catalog id 54).
 * Receipt audit report including the witness who approved each change, for offices that require a second
 * person to sign off on edits. The legacy screen picks this variant when feature RequireLedgerWitness is
 * on (it overrides the department variant).
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_LEDGER_RECEIPT_AUDIT` (line ~2235) calls the procedure as
 * `<SPName>(FromDate, ToDate)` and prints the result with the generic table engine (CCSControls
 * ExecuteReport; no .Designer.vb layout, but first ReportDataManipulation.AddSpacingReceiptAuditReport(dt,
 * "ReceiptNumber", "WITNESS")). The code names no procedure: it is only the catalog SPName for report 54
 * (`CALL GetCCSReports()`, gap report-catalog).
 *
 * Gaps (data/gaps.json): report-catalog, legacy-procedures, receipt-audit-fields.
 * County: Deployed county is Gaston, NC: only matters if Gaston had RequireLedgerWitness enabled (ask).
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildLedgerReceiptAuditWitnessData } from './build';
import { renderLedgerReceiptAuditWitnessCsv } from './csv';
import { renderLedgerReceiptAuditWitnessPdf } from './pdf';
import { query } from './query';

export const ledgerReceiptAuditWitnessReport = defineReport({
	meta: {
		id: 'ledger-receipt-audit-witness',
		title: 'Receipt Audit Report - Witness',
		category: 'Receipts',
		description: 'Lists receipt changes with the witness recorded for an edit.',
		legacyName: 'Receipt Audit Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildLedgerReceiptAuditWitnessData,
	summary: (data) => ({ rows: data.changeCount, totals: [] }),
	filename: ({ from, to }) => `ledger-receipt-audit-witness_${from}_${to}`,
	renderPdf: renderLedgerReceiptAuditWitnessPdf,
	renderCsv: renderLedgerReceiptAuditWitnessCsv,
});
