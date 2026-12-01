/**
 * Ledger - Fee Distribution (legacy RPT_LEDGER_FEE_DISTRIBUTION, catalog id 16): one-page summary of
 * how the money received in a period splits across fee buckets (state, county, automation, transfer tax...).
 * Used by finance to post revenue.
 *
 * Legacy data: catalog procedure for report id 16 (run `CALL GetCCSReports();` to get its SPName).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_LEDGER_FEE_DISTRIBUTION` → CCSExecuteReport (not the generic grid).
 * Legacy layout: ADRLedgerFeeDistribution (two fields: Labels, Values).
 * Gaps (data/gaps.json): report-catalog, legacy-procedures.
 *
 * TODO(params): the legacy screen also had a "By Transaction ID" mode that sends raw legacy receipt-item IDs
 * in FromDate/ToDate. Legacy ReceiptItemIDs are not NXT RcvReceiptItems.Id: map them or drop the mode.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildFeeDistributionData } from './build';
import { renderFeeDistributionCsv } from './csv';
import { renderFeeDistributionPdf } from './pdf';
import { query } from './query';

export const ledgerFeeDistributionReport = defineReport({
	meta: {
		id: 'ledger-fee-distribution',
		title: 'Ledger - Fee Distribution',
		category: 'Distribution',
		description: 'Displays fee distribution labels and amounts for the chosen period or transaction range.',
		legacyName: 'Ledger - Fee Distribution',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildFeeDistributionData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): which line is the grand total
	filename: ({ from, to }) => `ledger-fee-distribution_${from}_${to}`,
	renderPdf: renderFeeDistributionPdf,
	renderCsv: renderFeeDistributionCsv,
});
