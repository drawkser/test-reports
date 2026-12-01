/**
 * All Changes (legacy RPT_ALLCHANGES, catalog id 58).
 * Franklin County (TN) report of all edits made to records (index and receipts) in a period.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_ALLCHANGES` (line ~1508) calls the procedure as
 * `Get_AllChangesReport(FromDate, ToDate)` and prints the result with the generic table engine
 * (CCSControls ExecuteReport; no .Designer.vb layout). The code names it "Get_AllChangesReport", but that
 * variable is unused: the procedure actually run is the catalog SPName for report 58, so confirm the name
 * with `CALL GetCCSReports()` before exporting it.
 *
 * Gaps (data/gaps.json): legacy-procedures.
 * County: Franklin County, TN only. Not used by Gaston, NC (the deployed county): port only if a TN county
 * migrates.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildAllchangesData } from './build';
import { renderAllchangesCsv } from './csv';
import { renderAllchangesPdf } from './pdf';
import { query } from './query';

export const allchangesReport = defineReport({
	meta: {
		id: 'allchanges',
		title: 'All Changes',
		category: 'County-specific',
		description: 'Lists changes captured for Franklin County in the selected period. (Franklin County, TN)',
		legacyName: 'All Changes',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildAllchangesData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }),
	filename: ({ from, to }) => `allchanges_${from}_${to}`,
	renderPdf: renderAllchangesPdf,
	renderCsv: renderAllchangesCsv,
});
