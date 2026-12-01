/**
 * Recorded Pages Report (legacy RPT_RECORDED_PAGES, catalog id 42): Counts documents and pages recorded in a period (typically per book/document type) for workload and statistics.
 *
 * Legacy data: catalog procedure for report id 42 (run `CALL GetCCSReports();` to get its SPName; the name in code is only a hint: Get_RecordedDocPagesReport).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_RECORDED_PAGES`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): legacy-procedures.
 * Check LedgerReportsEnabled.RecordedPagesReport first: 0 means the county never used it.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildRecordedPagesData } from './build';
import { renderRecordedPagesCsv } from './csv';
import { renderRecordedPagesPdf } from './pdf';
import { query } from './query';

export const recordedPagesReport = defineReport({
	meta: {
		id: 'recorded-pages',
		title: 'Recorded Pages Report',
		category: 'Land Records',
		description: 'Counts of recorded documents and pages for a date range.',
		legacyName: 'Recorded Pages Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildRecordedPagesData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `recorded-pages_${from}_${to}`,
	renderPdf: renderRecordedPagesPdf,
	renderCsv: renderRecordedPagesCsv,
});
