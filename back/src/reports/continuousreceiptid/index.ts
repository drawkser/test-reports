/**
 * Continuous Receipt ID (legacy RPT_CONTINUOUSRECEIPTID, catalog id 67).
 * Lists receipts in number order for a period so auditors can confirm there are no missing receipt
 * numbers.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_CONTINUOUSRECEIPTID` (line ~1810) calls the procedure as
 * `Get_ContinuousReceiptIDReport(FromDate, ToDate)` and prints the result with the generic table engine
 * (CCSControls ExecuteReport; no .Designer.vb layout). The code names it "Get_ContinuousReceiptIDReport",
 * but that variable is unused: the procedure actually run is the catalog SPName for report 67, so confirm
 * the name with `CALL GetCCSReports()` before exporting it.
 *
 * Gaps (data/gaps.json): legacy-procedures.
 * County: Deployed county is Gaston, NC: check legacy LedgerReportsEnabled.ContinuousReceiptID in Gaston's
 * DB first; if it is 0, Gaston never used this report.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildContinuousreceiptidData } from './build';
import { renderContinuousreceiptidCsv } from './csv';
import { renderContinuousreceiptidPdf } from './pdf';
import { query } from './query';

export const continuousreceiptidReport = defineReport({
	meta: {
		id: 'continuousreceiptid',
		title: 'Continuous Receipt ID',
		category: 'Receipts',
		description: 'Shows the continuous receipt ID sequence over the selected period.',
		legacyName: 'Continuous Receipt ID',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildContinuousreceiptidData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Total', value: data.totals.total }] : [] }),
	filename: ({ from, to }) => `continuousreceiptid_${from}_${to}`,
	renderPdf: renderContinuousreceiptidPdf,
	renderCsv: renderContinuousreceiptidCsv,
});
