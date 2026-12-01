/**
 * Ledger Supplemental Summary Report (legacy RPT_SUPPLEMENTAL_SUMMARY, catalog id 38): Supplemental summary to the ledger summary for a date range.
 *
 * Legacy data: catalog procedure for report id 38 (run `CALL GetCCSReports();` to get its SPName; the name in code is only a hint: Get_LedgerSupplementalReport).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_SUPPLEMENTAL_SUMMARY`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): legacy-procedures.
 * Check LedgerReportsEnabled.SupplementalSummary first: 0 means the county never used it.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildSupplementalSummaryData } from './build';
import { renderSupplementalSummaryCsv } from './csv';
import { renderSupplementalSummaryPdf } from './pdf';
import { query } from './query';

export const supplementalSummaryReport = defineReport({
	meta: {
		id: 'supplemental-summary',
		title: 'Ledger Supplemental Summary Report',
		category: 'Ledger',
		description: 'Supplemental ledger summary of collections for a date range.',
		legacyName: 'Ledger Supplemental Summary Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildSupplementalSummaryData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `supplemental-summary_${from}_${to}`,
	renderPdf: renderSupplementalSummaryPdf,
	renderCsv: renderSupplementalSummaryCsv,
});
