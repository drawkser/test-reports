/**
 * Certified Copies (legacy RPT_CERTIFIED_COPIES, catalog id 52).
 * Certified copies issued in a period with their fees.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_CERTIFIED_COPIES` (line ~1144) calls the procedure as
 * `GetCertifiedCopyData(FromDate, ToDate)` and prints the result with the generic table engine
 * (CCSControls ExecuteReport; no .Designer.vb layout). The code names it "GetCertifiedCopyData", but that
 * variable is unused: the procedure actually run is the catalog SPName for report 52, so confirm the name
 * with `CALL GetCCSReports()` before exporting it.
 *
 * Gaps (data/gaps.json): legacy-procedures.
 * County: Deployed county is Gaston, NC: check legacy LedgerReportsEnabled.CertifiedCopies in Gaston's DB
 * first; if it is 0, Gaston never used this report.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildCertifiedCopiesData } from './build';
import { renderCertifiedCopiesCsv } from './csv';
import { renderCertifiedCopiesPdf } from './pdf';
import { query } from './query';

export const certifiedCopiesReport = defineReport({
	meta: {
		id: 'certified-copies',
		title: 'Certified Copies',
		category: 'Receipts',
		description: 'Shows certified copy activity in the selected period.',
		legacyName: 'Certified Copies',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildCertifiedCopiesData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Pages', value: data.totals.pageCount }, { label: 'Fee', value: data.totals.lineTotal }] : [] }),
	filename: ({ from, to }) => `certified-copies_${from}_${to}`,
	renderPdf: renderCertifiedCopiesPdf,
	renderCsv: renderCertifiedCopiesCsv,
});
