/**
 * User Workflow Statistics (legacy RPT_USER_WORKFLOW, catalog id 40): Per-user productivity: how many documents each staff member receipted, indexed, rekeyed and reviewed in a period, and time spent.
 *
 * Legacy data: catalog procedure for report id 40 (run `CALL GetCCSReports();` to get its SPName).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_USER_WORKFLOW`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): report-catalog, legacy-procedures, indexing-history.
 * Legacy sources: IndexingWork(UserID, DocNo, StartTime, Duration, WorkType 1 = cashiering/eRecording, 10 = index, 20 = rekey, 30 = review) and DocWorkflowUser(DocNo, UserName).
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildUserWorkflowData } from './build';
import { renderUserWorkflowCsv } from './csv';
import { renderUserWorkflowPdf } from './pdf';
import { query } from './query';

export const userWorkflowReport = defineReport({
	meta: {
		id: 'user-workflow',
		title: 'User Workflow Statistics',
		category: 'Indexing',
		description: 'Per-user counts of workflow activity (receipting/indexing/verification work) for a date range.',
		legacyName: 'User Workflow Statistics',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildUserWorkflowData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `user-workflow_${from}_${to}`,
	renderPdf: renderUserWorkflowPdf,
	renderCsv: renderUserWorkflowCsv,
});
