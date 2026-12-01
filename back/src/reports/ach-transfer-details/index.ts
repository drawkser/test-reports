/**
 * ACH Transfer Details Report (legacy RPT_ACH_TRANSFER_DETAILS): receipts paid by ACH in a receipt date
 * range, in date order, with the payer and each recorded instrument (code, book, page, time), plus daily,
 * per-vendor and report totals. Used for day-by-day ACH reconciliation with instrument detail.
 * Legacy: CLedgerACHReport.vb (Generate / manipulateData) + ADRACHTransferSummaryReport (layout).
 * The by-vendor variant (../ach-transfer-summary) reuses this build, PDF and CSV with its own query order.
 *
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildAchTransferData } from './build';
import { renderAchTransferCsv } from './csv';
import { renderAchTransferPdf } from './pdf';
import { query } from './query';

export const achTransferDetailsReport = defineReport({
	meta: {
		id: 'ach-transfer-details',
		title: 'ACH Transfer Details Report',
		category: 'Payments',
		description: 'ACH receipts with payer and instrument details in receipt-date order, with daily, per-vendor and report totals.',
		legacyName: 'ACH Transfer Details Report',
		formats: ['pdf', 'csv'],
		status: 'ready',
	},
	// TODO(params): legacy also offered a receipt-number range instead of dates, and station (receipt
	// number suffix), receiver, department and location filters (printed as "Selected Department: …" /
	// "Selected Location: …" in the header). Only the date range is ported.
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: (rows, params, ctx) => buildAchTransferData(rows, params, ctx),
	summary: (data) => ({
		rows: data.receiptCount,
		totals: [
			{ label: 'ACH Total', value: data.reportTotal },
			...data.vendorReportTotals.map((v) => ({ label: v.vendor, value: v.amount })),
		],
	}),
	filename: ({ from, to }) => `ach-transfer-details_${from}_${to}`,
	renderPdf: renderAchTransferPdf,
	renderCsv: renderAchTransferCsv,
});
