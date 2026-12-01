/**
 * Fee Distribution Summary Report (legacy RPT_FEE_DISTRIBUTION_SUMMARY, catalog id 25): Summary of fees distributed to each fund for a date or transaction range.
 *
 * Legacy data: catalog procedure for report id 25 (run `CALL GetCCSReports();` to get its SPName).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_FEE_DISTRIBUTION_SUMMARY`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): report-catalog, legacy-procedures.
 * Ohio counties print it as "Daily Pay In - Recorder" (ctlLedgerReports.vb renames the catalog title when State = "OH").
 * Check LedgerReportsEnabled.FeeDistributionSummary first: 0 means the county never used it.
 *
 * TODO(params): the legacy screen also had a "By Transaction ID" mode that sends raw legacy receipt-item IDs in the same two arguments. Legacy ReceiptItemIDs are not NXT RcvReceiptItems.Id: map them or drop the mode (ask the business). Only "By Date" is ported.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildFeeDistributionSummaryData } from './build';
import { renderFeeDistributionSummaryCsv } from './csv';
import { renderFeeDistributionSummaryPdf } from './pdf';
import { query } from './query';

export const feeDistributionSummaryReport = defineReport({
	meta: {
		id: 'fee-distribution-summary',
		title: 'Fee Distribution Summary Report',
		category: 'Distribution',
		description: "Summary of collected fees by distribution fund for a date or receipt-number range (titled 'Daily Pay In - Recorder' in OH).",
		legacyName: 'Fee Distribution Summary Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildFeeDistributionSummaryData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `fee-distribution-summary_${from}_${to}`,
	renderPdf: renderFeeDistributionSummaryPdf,
	renderCsv: renderFeeDistributionSummaryCsv,
});
