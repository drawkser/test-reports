/**
 * Nelson Doc Storage (legacy RPT_NELSONDOCSTORAGE, catalog id 69).
 * Nelson County document-storage fee collected per period.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_NELSONDOCSTORAGE` (line ~1895) calls the procedure as
 * `Get_DocStorageFeeReport(FromDate, ToDate)` and prints the result with the generic table engine
 * (CCSControls ExecuteReport; no .Designer.vb layout). The code names it "Get_DocStorageFeeReport", but
 * that variable is unused: the procedure actually run is the catalog SPName for report 69, so confirm the
 * name with `CALL GetCCSReports()` before exporting it.
 *
 * Gaps (data/gaps.json): legacy-procedures.
 * County: Nelson County (KY) only. Not used by Gaston, NC (the deployed county): port only if Nelson
 * migrates.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildNelsondocstorageData } from './build';
import { renderNelsondocstorageCsv } from './csv';
import { renderNelsondocstoragePdf } from './pdf';
import { query } from './query';

export const nelsondocstorageReport = defineReport({
	meta: {
		id: 'nelsondocstorage',
		title: 'Nelson Doc Storage',
		category: 'County-specific',
		description: 'Shows Nelson County document storage fees in the selected period. (Nelson County)',
		legacyName: 'Nelson Doc Storage',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildNelsondocstorageData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Storage Fee', value: data.totals.docStorageFee }] : [] }),
	filename: ({ from, to }) => `nelsondocstorage_${from}_${to}`,
	renderPdf: renderNelsondocstoragePdf,
	renderCsv: renderNelsondocstorageCsv,
});
