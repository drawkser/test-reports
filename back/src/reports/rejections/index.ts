/**
 * Rejection Report (legacy RPT_REJECTIONS, catalog id 60).
 * Franklin County (TN) list of documents rejected in a period and why (counter rejection letters and
 * eRecording rejections).
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_REJECTIONS` (line ~1592) calls the procedure as
 * `Get_RejectionReport(FromDate, ToDate)` and prints the result with the generic table engine (CCSControls
 * ExecuteReport; no .Designer.vb layout). The code names it "Get_RejectionReport", but that variable is
 * unused: the procedure actually run is the catalog SPName for report 60, so confirm the name with `CALL
 * GetCCSReports()` before exporting it.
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
import { buildRejectionsData } from './build';
import { renderRejectionsCsv } from './csv';
import { renderRejectionsPdf } from './pdf';
import { query } from './query';

export const rejectionsReport = defineReport({
	meta: {
		id: 'rejections',
		title: 'Rejection Report',
		category: 'County-specific',
		description: 'Lists rejected documents for Franklin County in the selected period. (Franklin County, TN)',
		legacyName: 'Rejection Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildRejectionsData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }),
	filename: ({ from, to }) => `rejections_${from}_${to}`,
	renderPdf: renderRejectionsPdf,
	renderCsv: renderRejectionsCsv,
});
