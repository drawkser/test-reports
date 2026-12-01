/**
 * Pay In Office (legacy RPT_PAYIN_OFFICE, catalog id 55).
 * Brown County (OH) pay-in sheet of office (counter) receipts for the county treasurer.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_PAYIN_OFFICE` (line ~1185) calls the procedure as
 * `Get_OHPayInReport(FromDate, ToDate, inType)` and prints the result with the generic table engine
 * (CCSControls ExecuteReport; no .Designer.vb layout). The code names it "Get_OHPayInReport", but that
 * variable is unused: the procedure actually run is the catalog SPName for report 55, so confirm the name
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
import { buildPayinOfficeData } from './build';
import { renderPayinOfficeCsv } from './csv';
import { renderPayinOfficePdf } from './pdf';
import { query } from './query';

export const payinOfficeReport = defineReport({
	meta: {
		id: 'payin-office',
		title: 'Pay In Office',
		category: 'County-specific',
		description: 'Shows office pay-in amounts for the selected period. (Brown County, OH)',
		legacyName: 'Pay In Office',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildPayinOfficeData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Amount', value: data.totals.amount }] : [] }),
	filename: ({ from, to }) => `payin-office_${from}_${to}`,
	renderPdf: renderPayinOfficePdf,
	renderCsv: renderPayinOfficeCsv,
});
