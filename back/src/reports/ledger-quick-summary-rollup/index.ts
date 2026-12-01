/**
 * Ledger Quick Summary Report - Rollup (legacy RPT_LEDGER_QUICK_SUMMARY_ROLLUP): the Ledger Quick
 * Summary rolled up per book and receipt code across the whole range (no per-day rows). Used for monthly
 * NC fund reporting.
 *
 * Legacy data: same inline SQL as ledger-quick-summary with IsRollup = True (CDalLedger.LoadQuickSummaryLedgerReportItems),
 * or GetLedgerQuickSummaryRollupReport when feature UseNewQuickSummaryRollupFormat is on.
 * Legacy screen: ctlLedgerReports.vb `Case RPT_LEDGER_QUICK_SUMMARY_ROLLUP`. Layout: ADRLedgerQuickSummaryReport.
 * Gaps (data/gaps.json): vital-fees, doctype-recvcode, legacy-procedures (+ nc-marriage-items, item-void).
 * Logic, layout and CSV are shared with ../ledger-quick-summary; this folder only has its own SQL.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildQuickSummaryRollupData } from './build';
import { renderQuickSummaryRollupCsv } from './csv';
import { renderQuickSummaryRollupPdf } from './pdf';
import { query } from './query';

export const ledgerQuickSummaryRollupReport = defineReport({
	meta: {
		id: 'ledger-quick-summary-rollup',
		title: 'Ledger Quick Summary Report - Rollup',
		category: 'Ledger',
		description: 'Same as Ledger Quick Summary but rolled up per book/doc type across the whole range (no per-day breakdown).',
		legacyName: 'Ledger Quick Summary Report - Rollup',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildQuickSummaryRollupData,
	summary: (data) => ({ rows: data.itemCount, totals: [{ label: 'Line Total', value: data.lineTotal }] }),
	filename: ({ from, to }) => `ledger-quick-summary-rollup_${from}_${to}`,
	renderPdf: renderQuickSummaryRollupPdf,
	renderCsv: renderQuickSummaryRollupCsv,
});
