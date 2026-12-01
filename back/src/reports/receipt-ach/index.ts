/**
 * Daily ACH Report (legacy RPT_RECEIPT_ACH): receipts paid by ACH (eRecording vendors such as
 * Simplifile) in a receipt date range, with daily, per-vendor and report totals, used to reconcile
 * ACH deposits against the bank. Legacy: CLedgerACHReport.vb (Generate / manipulateData, `Else`
 * branch) + ADRACHTransferSummaryReport (layout).
 *
 * Differs from legacy on purpose: one line and one count per receipt (legacy repeated and re-counted a
 * receipt once per item); see build.ts.
 *
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildDailyAchData } from './build';
import { renderDailyAchCsv } from './csv';
import { renderDailyAchPdf } from './pdf';
import { query } from './query';

export const receiptAchReport = defineReport({
	meta: {
		id: 'receipt-ach',
		title: 'Daily ACH Report',
		category: 'Payments',
		description: 'ACH receipts and vendors in a receipt date range, with daily, per-vendor and report totals.',
		legacyName: 'Daily ACH Report',
		formats: ['pdf', 'csv'],
		status: 'ready',
	},
	// TODO(params): legacy also offered a receipt-number range instead of dates, and station (receipt
	// number suffix), receiver, department and location filters (printed as "Selected Department: …" /
	// "Selected Location: …" in the header). Only the date range is ported.
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildDailyAchData,
	summary: (data) => ({
		rows: data.receiptCount,
		totals: [
			{ label: 'ACH Total', value: data.reportTotal },
			...data.vendorReportTotals.map((v) => ({ label: v.vendor, value: v.amount })),
		],
	}),
	filename: ({ from, to }) => `receipt-ach_${from}_${to}`,
	renderPdf: renderDailyAchPdf,
	renderCsv: renderDailyAchCsv,
});
