/**
 * Count by Doc Type (legacy RPT_COUNT_BY_DOC_TYPE, catalog id 50).
 * Number of documents recorded per document type in a period.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_COUNT_BY_DOC_TYPE` (line ~1014) calls the procedure as
 * `GetCountByDocType(FromDate, ToDate)` and prints the result with the generic table engine (CCSControls
 * ExecuteReport; no .Designer.vb layout). The code names it "GetCountByDocType", but that variable is
 * unused: the procedure actually run is the catalog SPName for report 50, so confirm the name with `CALL
 * GetCCSReports()` before exporting it.
 *
 * Gaps (data/gaps.json): legacy-procedures.
 * County: Deployed county is Gaston, NC: check legacy LedgerReportsEnabled.CountByDocType in Gaston's DB
 * first; if it is 0, Gaston never used this report.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildCountByDocTypeData } from './build';
import { renderCountByDocTypeCsv } from './csv';
import { renderCountByDocTypePdf } from './pdf';
import { query } from './query';

export const countByDocTypeReport = defineReport({
	meta: {
		id: 'count-by-doc-type',
		title: 'Count by Doc Type',
		category: 'Land Records',
		description: 'Counts documents by document type over the selected period.',
		legacyName: 'Count by Doc Type',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildCountByDocTypeData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Count', value: data.totals.docCount }] : [] }),
	filename: ({ from, to }) => `count-by-doc-type_${from}_${to}`,
	renderPdf: renderCountByDocTypePdf,
	renderCsv: renderCountByDocTypeCsv,
});
