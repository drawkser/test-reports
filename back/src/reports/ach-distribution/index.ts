/**
 * ACH Distribution (legacy RPT_ACH_DISTRIBUTION, catalog id 32): Breaks down ACH payments (mostly eRecording vendors) by vendor and by the fees they paid for.
 *
 * Legacy data: catalog procedure for report id 32 (run `CALL GetCCSReports();` to get its SPName).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_ACH_DISTRIBUTION`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): report-catalog, legacy-procedures.
 * Check LedgerReportsEnabled.ACHDistribution first: 0 means the county never used it.
 *
 * TODO(params): the legacy screen also had a "By Transaction ID" mode that sends raw legacy receipt-item IDs in the same two arguments. Legacy ReceiptItemIDs are not NXT RcvReceiptItems.Id: map them or drop the mode (ask the business). Only "By Date" is ported.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildAchDistributionData } from './build';
import { renderAchDistributionCsv } from './csv';
import { renderAchDistributionPdf } from './pdf';
import { query } from './query';

export const achDistributionReport = defineReport({
	meta: {
		id: 'ach-distribution',
		title: 'ACH Distribution',
		category: 'Payments',
		description: 'Fee distribution breakdown for receipts paid by ACH in a date or receipt-number range.',
		legacyName: 'ACH Distribution',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildAchDistributionData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `ach-distribution_${from}_${to}`,
	renderPdf: renderAchDistributionPdf,
	renderCsv: renderAchDistributionCsv,
});
