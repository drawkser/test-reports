/**
 * ERecording Activity Report (legacy RPT_ERECORDING_ACTIVITY, catalog id 31): Lists eRecording packages/documents received and receipted in a period (submitter, documents, fees), followed automatically by the totals report.
 *
 * Legacy data: catalog procedure for report id 31 (run `CALL GetCCSReports();` to get its SPName).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_ERECORDING_ACTIVITY`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): report-catalog, legacy-procedures, erecording-activity.
 * After printing, the legacy screen also runs catalog id 33 (erecording-activity-totals) with the same arguments.
 * ReportDataManipulation.UpdateERecActivityReport(dt) is called but its result is discarded: the raw procedure rows are printed.
 *
 * TODO(params): the legacy screen also had a "By Transaction ID" mode that sends raw legacy receipt-item IDs in FromDate/ToDate. Legacy ReceiptItemIDs are not NXT RcvReceiptItems.Id: map them or drop the mode (ask the business). Only "By Date" is ported.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildErecordingActivityData } from './build';
import { renderErecordingActivityCsv } from './csv';
import { renderErecordingActivityPdf } from './pdf';
import { query } from './query';

export const erecordingActivityReport = defineReport({
	meta: {
		id: 'erecording-activity',
		title: 'ERecording Activity Report',
		category: 'Land Records',
		description: 'Lists eRecording submissions/packages and their activity for a date or id range.',
		legacyName: 'ERecording Activity Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildErecordingActivityData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `erecording-activity_${from}_${to}`,
	renderPdf: renderErecordingActivityPdf,
	renderCsv: renderErecordingActivityCsv,
});
