/**
 * Daily Receipts - Cash Drawer Ledger Report (legacy RPT_DAILY_CASHDRAWER_RECEIPTS): the receipts of one
 * day grouped by cash drawer, with check/cash/ACH/card/escrow amounts per receipt and drawer totals; used to
 * balance each drawer.
 *
 * Legacy data: inline SQL in CLedgerDailyReceiptsReport.vb getItems() plus the drawer assignment tables
 * (CCSCashDrawerUserAssignment / CCSCashDrawerStationAssignment) and procedure IsCashDrawerByUsername.
 * Legacy screen: ctlLedgerReports.vb `Case RPT_DAILY_CASHDRAWER_RECEIPTS`. Layout: ADRLedgerDailyStationReceipts.
 * Gaps (data/gaps.json): legacy-procedures, cash-drawers, refunds.
 * Runs today with stations standing in for drawers and RefundDue = 0.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { isIsoDate } from '../shared/dates';
import type { ParamDef } from '../types';
import { buildCashDrawerData } from './build';
import { renderCashDrawerCsv } from './csv';
import { renderCashDrawerPdf } from './pdf';
import { query, type CashDrawerParams } from './query';

/** Legacy passes the From field as both From and To: the report covers one day. */
const PARAMS: ParamDef[] = [{ name: 'date', label: 'Date', type: 'date', required: true, description: 'Receipt day' }];

function parseParams(body: unknown): CashDrawerParams | string {
	const { date } = (body ?? {}) as Record<string, unknown>;
	return isIsoDate(date) ? { date } : '`date` must be a date in YYYY-MM-DD format';
}

export const dailyCashdrawerReceiptsReport = defineReport({
	meta: {
		id: 'daily-cashdrawer-receipts',
		title: 'Daily Receipts - Cash Drawer Ledger Report',
		category: 'Receipts',
		description: 'Lists receipt collections and payment totals grouped by configured cash drawers.',
		legacyName: 'Daily Receipts - Cash Drawer Ledger Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: PARAMS,
	parseParams,
	query,
	build: buildCashDrawerData,
	summary: (data) => ({
		rows: data.receiptCount,
		totals: [
			{ label: 'Check', value: data.combined.check },
			{ label: 'Cash', value: data.combined.cash },
			{ label: 'ACH', value: data.combined.ach },
			{ label: 'Card', value: data.combined.payAccount },
			{ label: 'Escrow', value: data.combined.escrow },
		],
	}),
	filename: ({ date }) => `daily-cashdrawer-receipts_${date}`,
	renderPdf: renderCashDrawerPdf,
	renderCsv: renderCashDrawerCsv,
});
