/**
 * Nelson Transfer Tax (legacy RPT_NELSONXFER, catalog id 70).
 * Nelson County transfer-tax collections per period.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_NELSONXFER` (line ~1939) calls the procedure as
 * `Get_XferTaxReport(FromDate, ToDate)` and prints the result with the generic table engine (CCSControls
 * ExecuteReport; no .Designer.vb layout). The code names it "Get_XferTaxReport", but that variable is
 * unused: the procedure actually run is the catalog SPName for report 70, so confirm the name with `CALL
 * GetCCSReports()` before exporting it.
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
import { buildNelsonxferData } from './build';
import { renderNelsonxferCsv } from './csv';
import { renderNelsonxferPdf } from './pdf';
import { query } from './query';

export const nelsonxferReport = defineReport({
	meta: {
		id: 'nelsonxfer',
		title: 'Nelson Transfer Tax',
		category: 'County-specific',
		description: 'Shows Nelson County transfer tax collections in the selected period. (Nelson County)',
		legacyName: 'Nelson Transfer Tax',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildNelsonxferData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Valuation', value: data.totals.valuation }, { label: 'Transfer Tax', value: data.totals.xferStamps }, { label: 'Transfer Fee', value: data.totals.landTransferFee }] : [] }),
	filename: ({ from, to }) => `nelsonxfer_${from}_${to}`,
	renderPdf: renderNelsonxferPdf,
	renderCsv: renderNelsonxferCsv,
});
