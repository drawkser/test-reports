/**
 * Credit Card Report (legacy RPT_CARD_NOREADER, catalog id 59).
 * Franklin County (TN) list of card payments keyed without a card reader.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_CARD_NOREADER` (line ~1550) calls the procedure as
 * `Get_CardReport_NoReader(FromDate, ToDate)` and prints the result with the generic table engine
 * (CCSControls ExecuteReport; no .Designer.vb layout). The code names it "Get_CardReport_NoReader", but
 * that variable is unused: the procedure actually run is the catalog SPName for report 59, so confirm the
 * name with `CALL GetCCSReports()` before exporting it.
 *
 * Gaps (data/gaps.json): legacy-procedures, card-processor.
 * County: Franklin County, TN only. Not used by Gaston, NC (the deployed county): port only if a TN county
 * migrates.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildCardNoreaderData } from './build';
import { renderCardNoreaderCsv } from './csv';
import { renderCardNoreaderPdf } from './pdf';
import { query } from './query';

export const cardNoreaderReport = defineReport({
	meta: {
		id: 'card-noreader',
		title: 'Credit Card Report',
		category: 'County-specific',
		description: 'Lists card activity for the no-reader reporting workflow. (Franklin County, TN)',
		legacyName: 'Credit Card Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildCardNoreaderData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Amount', value: data.totals.amount }] : [] }),
	filename: ({ from, to }) => `card-noreader_${from}_${to}`,
	renderPdf: renderCardNoreaderPdf,
	renderCsv: renderCardNoreaderCsv,
});
