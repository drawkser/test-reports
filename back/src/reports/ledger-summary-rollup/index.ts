/**
 * Ledger Summary Report - Rollup (legacy RPT_LEDGER_SUMMARY_ROLLUP): the Ledger Summary collapsed per instrument code
 * over the whole range (no per-day rows). Used for monthly / period fund distribution.
 * Legacy: CLedgerReportSummary.vb with IsRollup = True + CDalLedger.LoadSummaryLedgerReportItems + ADRLedgerSummaryReport.
 * Gaps (data/gaps.json): same as ledger-summary (vital-fees, state-fees, hunt-fish-licenses, doctype-recvcode).
 * build.ts / pdf.ts / csv.ts reuse ../ledger-summary; only the query (GROUP BY code) differs.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseStationReceiverParams, STATION_RECEIVER_PARAMS } from '../shared/params';
import { buildLedgerRollupData } from './build';
import { renderLedgerRollupCsv } from './csv';
import { renderLedgerRollupPdf } from './pdf';
import { query } from './query';

export const ledgerSummaryRollupReport = defineReport({
	meta: {
		id: 'ledger-summary-rollup',
		title: 'Ledger Summary Report - Rollup',
		category: 'Ledger',
		description: 'Rolls up instrument counts and allocated fees by document code across the selected interval.',
		legacyName: 'Ledger Summary Report - Rollup',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: [...DATE_RANGE_PARAMS, ...STATION_RECEIVER_PARAMS],
	parseParams: parseStationReceiverParams,
	query,
	build: buildLedgerRollupData,
	summary: (data) => ({ rows: data.itemCount, totals: [{ label: 'Report Total', value: data.reportLineTotal }] }),
	filename: ({ from, to }) => `ledger-summary-rollup_${from}_${to}`,
	renderPdf: renderLedgerRollupPdf,
	renderCsv: renderLedgerRollupCsv,
});
