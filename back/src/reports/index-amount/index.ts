/**
 * Additional Index Amount (legacy RPT_INDEX_AMOUNT, catalog id 47).
 * Lists land records with the extra 'amount' captured in additional index data (e.g. consideration) for a
 * period.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_INDEX_AMOUNT` (line ~866) calls the procedure as
 * `GetAdditionalIndexAmountData(FromDate, ToDate)` and prints the result with the generic table engine
 * (CCSControls ExecuteReport; no .Designer.vb layout). The code names it "GetAdditionalIndexAmountData",
 * but that variable is unused: the procedure actually run is the catalog SPName for report 47, so confirm
 * the name with `CALL GetCCSReports()` before exporting it.
 *
 * Gaps (data/gaps.json): legacy-procedures.
 * County: Deployed county is Gaston, NC: check legacy LedgerReportsEnabled.AdditionalIndexAmount in
 * Gaston's DB first; if it is 0, Gaston never used this report.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildIndexAmountData } from './build';
import { renderIndexAmountCsv } from './csv';
import { renderIndexAmountPdf } from './pdf';
import { query } from './query';

export const indexAmountReport = defineReport({
	meta: {
		id: 'index-amount',
		title: 'Additional Index Amount',
		category: 'Indexing',
		description: "Lists documents with the additional-index 'amount' field (e.g. consideration/loan amount) for a date range.",
		legacyName: 'Additional Index Amount',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildIndexAmountData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Amount', value: data.totals.amount }, { label: 'Consideration', value: data.totals.consideration }, { label: 'Recorded Amount', value: data.totals.recordedAmount }] : [] }),
	filename: ({ from, to }) => `index-amount_${from}_${to}`,
	renderPdf: renderIndexAmountPdf,
	renderCsv: renderIndexAmountCsv,
});
