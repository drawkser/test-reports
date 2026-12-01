/**
 * Attorney Stamp Report (legacy RPT_ATTORNEY_STAMP, catalog id 45): Lists documents recorded with an attorney stamp in a period (NC attorney certification).
 *
 * Legacy data: catalog procedure for report id 45 (run `CALL GetCCSReports();` to get its SPName; the name in code is only a hint: GetAttorneyStampReport).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_ATTORNEY_STAMP`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): legacy-procedures.
 * Check LedgerReportsEnabled.AttorneyStamp first: 0 means the county never used it.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildAttorneyStampData } from './build';
import { renderAttorneyStampCsv } from './csv';
import { renderAttorneyStampPdf } from './pdf';
import { query } from './query';

export const attorneyStampReport = defineReport({
	meta: {
		id: 'attorney-stamp',
		title: 'Attorney Stamp Report',
		category: 'Land Records',
		description: 'Lists recorded documents flagged with an attorney stamp in a date range.',
		legacyName: 'Attorney Stamp Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildAttorneyStampData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `attorney-stamp_${from}_${to}`,
	renderPdf: renderAttorneyStampPdf,
	renderCsv: renderAttorneyStampCsv,
});
