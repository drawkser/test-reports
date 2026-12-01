/**
 * Pay In Erecording (legacy RPT_PAYIN_EREC, catalog id 56).
 * Brown County (OH) pay-in sheet for eRecording receipts for the county treasurer.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_PAYIN_EREC` (line ~1233) calls the procedure as
 * `Get_OHPayInReport(FromDate, ToDate, inType)` and prints the result with the generic table engine
 * (CCSControls ExecuteReport; no .Designer.vb layout). The code names it "Get_OHPayInReport", but that
 * variable is unused: the procedure actually run is the catalog SPName for report 56, so confirm the name
 * with `CALL GetCCSReports()` before exporting it.
 *
 * Get_OHPayInReport serves the three pay-in reports (payin-office, payin-erec, payin-card); only inType
 * and the title suffix differ. Each folder stays self-contained: keep their query.sql files in sync when
 * porting.
 *
 * Gaps (data/gaps.json): legacy-procedures.
 * County: Brown County, OH only (title is set at runtime to "<COUNTY> COUNTY RECORDER'S OFFICE..."). Not
 * used by Gaston, NC (the deployed county): port only if an OH county migrates.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildPayinErecData } from './build';
import { renderPayinErecCsv } from './csv';
import { renderPayinErecPdf } from './pdf';
import { query } from './query';

export const payinErecReport = defineReport({
	meta: {
		id: 'payin-erec',
		title: 'Pay In Erecording',
		category: 'County-specific',
		description: 'Shows eRecording pay-in amounts for the selected period. (Brown County, OH)',
		legacyName: 'Pay In Erecording',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildPayinErecData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Amount', value: data.totals.amount }] : [] }),
	filename: ({ from, to }) => `payin-erec_${from}_${to}`,
	renderPdf: renderPayinErecPdf,
	renderCsv: renderPayinErecCsv,
});
