/**
 * Ledger Quick Summary Report (legacy RPT_LEDGER_QUICK_SUMMARY): NC quick ledger. Per book category
 * and receipt day, the count and line total of each receipt code with up to four fee columns, then
 * category, fee-type and report totals. Used daily by NC finance staff.
 *
 * Legacy data: inline SQL in CDalLedger.LoadQuickSummaryLedgerReportItems (no procedure), except counties
 * with feature UseNewQuickSummaryRollupFormat, which call GetLedgerQuickSummaryRollupReport.
 * Legacy logic: CLedgerReportSummary.vb GenerateQuick / manipulateQuickData. Layout: ADRLedgerQuickSummaryReport.
 * Legacy screen: ctlLedgerReports.vb `Case RPT_LEDGER_QUICK_SUMMARY`.
 * Gaps (data/gaps.json): vital-fees, doctype-recvcode, legacy-procedures (+ nc-marriage-items, item-void).
 * Runs today for land-records, no-book and escrow-credit rows; vital-records and marriage rows are omitted.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildQuickSummaryData } from './build';
import { renderQuickSummaryCsv } from './csv';
import { renderQuickSummaryPdf } from './pdf';
import { query } from './query';

export const ledgerQuickSummaryReport = defineReport({
	meta: {
		id: 'ledger-quick-summary',
		title: 'Ledger Quick Summary Report',
		category: 'Ledger',
		description: 'Per book/day count and line total by doc type with up to 4 fee columns, plus fee-type and payment-type totals.',
		legacyName: 'Ledger Quick Summary Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildQuickSummaryData,
	summary: (data) => ({
		rows: data.itemCount,
		totals: [{ label: 'Line Total', value: data.lineTotal }],
	}),
	filename: ({ from, to }) => `ledger-quick-summary_${from}_${to}`,
	renderPdf: renderQuickSummaryPdf,
	renderCsv: renderQuickSummaryCsv,
});
