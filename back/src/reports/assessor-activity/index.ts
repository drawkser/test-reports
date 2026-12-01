/**
 * Assessor Activity (legacy RPT_ASSESSOR_ACTIVITY, catalog id 51).
 * Property transfers recorded in a period with parcel/map info, sent to the tax assessor.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_ASSESSOR_ACTIVITY` (line ~1101) calls the procedure as
 * `GetAssessorActivity(FromDate, ToDate)` and prints the result with the generic table engine (CCSControls
 * ExecuteReport; no .Designer.vb layout). The code names it "GetAssessorActivity", but that variable is
 * unused: the procedure actually run is the catalog SPName for report 51, so confirm the name with `CALL
 * GetCCSReports()` before exporting it.
 *
 * Gaps (data/gaps.json): legacy-procedures.
 * County: Deployed county is Gaston, NC: check legacy LedgerReportsEnabled.AssessorActivity in Gaston's DB
 * first; if it is 0, Gaston never used this report.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildAssessorActivityData } from './build';
import { renderAssessorActivityCsv } from './csv';
import { renderAssessorActivityPdf } from './pdf';
import { query } from './query';

export const assessorActivityReport = defineReport({
	meta: {
		id: 'assessor-activity',
		title: 'Assessor Activity',
		category: 'Land Records',
		description: 'Shows recorded activity for the assessor over the selected period.',
		legacyName: 'Assessor Activity',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildAssessorActivityData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Consideration', value: data.totals.consideration }, { label: 'Excise Tax', value: data.totals.xferStamps }] : [] }),
	filename: ({ from, to }) => `assessor-activity_${from}_${to}`,
	renderPdf: renderAssessorActivityPdf,
	renderCsv: renderAssessorActivityCsv,
});
