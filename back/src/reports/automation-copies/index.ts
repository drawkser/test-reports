/**
 * Copies Automation Fund (legacy RPT_AUTOMATION_COPIES, catalog id 49).
 * Copies sold in a period and the automation-fund share of those copy fees (NC automation enhancement
 * fund).
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_AUTOMATION_COPIES` (line ~1058) calls the procedure as
 * `GetCopiesAutomationData(FromDate, ToDate)` and prints the result with the generic table engine
 * (CCSControls ExecuteReport; no .Designer.vb layout). The code names it "GetCopiesAutomationData", but
 * that variable is unused: the procedure actually run is the catalog SPName for report 49, so confirm the
 * name with `CALL GetCCSReports()` before exporting it.
 *
 * Gaps (data/gaps.json): legacy-procedures.
 * County: NC-specific fund, so likely relevant to Gaston, NC (the deployed county). Check legacy
 * LedgerReportsEnabled.CopiesAutomation in Gaston's DB first; if it is 0, Gaston never used this report.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildAutomationCopiesData } from './build';
import { renderAutomationCopiesCsv } from './csv';
import { renderAutomationCopiesPdf } from './pdf';
import { query } from './query';

export const automationCopiesReport = defineReport({
	meta: {
		id: 'automation-copies',
		title: 'Copies Automation Fund',
		category: 'Distribution',
		description: 'Summarizes the automation fund amounts associated with copies in the selected period.',
		legacyName: 'Copies Automation Fund',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildAutomationCopiesData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Pages', value: data.totals.pageCount }, { label: 'Copy Fees', value: data.totals.lineTotal }, { label: 'Automation Fund', value: data.totals.automationFund }] : [] }),
	filename: ({ from, to }) => `automation-copies_${from}_${to}`,
	renderPdf: renderAutomationCopiesPdf,
	renderCsv: renderAutomationCopiesCsv,
});
