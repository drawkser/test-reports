/**
 * ERecording Activity Report Totals (legacy RPT_ERECORDING_ACTIVITY_TOTALS, catalog id 33): Totals page for the eRecording activity report (counts and fees per submitter/day); printed right after erecording-activity.
 *
 * Legacy data: catalog procedure for report id 33 (run `CALL GetCCSReports();` to get its SPName).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_ERECORDING_ACTIVITY_TOTALS`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): report-catalog, legacy-procedures, erecording-activity.
 * No menu entry of its own: ctlLedgerReports.vb chains it right after erecording-activity (catalog id 31) with the same arguments. Consider making it the totals section of that report.
 *
 * TODO(params): the legacy screen also had a "By Transaction ID" mode that sends raw legacy receipt-item IDs in FromDate/ToDate. Legacy ReceiptItemIDs are not NXT RcvReceiptItems.Id: map them or drop the mode (ask the business). Only "By Date" is ported.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildErecordingActivityTotalsData } from './build';
import { renderErecordingActivityTotalsCsv } from './csv';
import { renderErecordingActivityTotalsPdf } from './pdf';
import { query } from './query';

export const erecordingActivityTotalsReport = defineReport({
	meta: {
		id: 'erecording-activity-totals',
		title: 'ERecording Activity Report Totals',
		category: 'Land Records',
		description: 'Totals companion to the ERecording Activity Report (no own menu entry; runs automatically after report 31).',
		legacyName: 'ERecording Activity Report Totals',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildErecordingActivityTotalsData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `erecording-activity-totals_${from}_${to}`,
	renderPdf: renderErecordingActivityTotalsPdf,
	renderCsv: renderErecordingActivityTotalsCsv,
});
