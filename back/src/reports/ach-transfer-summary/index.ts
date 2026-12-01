/**
 * ACH Transfer Details By Vendor Report (legacy RPT_ACH_TRANSFER_SUMMARY, "JIRA 1664": it replaced the old
 * ACH Transfer Summary report): the ACH Transfer Details Report sorted by vendor first, used to match vendor
 * batch statements to recorded documents. Legacy: CLedgerACHReport.vb (Generate with isByVendor = True)
 * + ADRACHTransferSummaryReport (layout).
 *
 * Only query.sql (the vendor-first ORDER BY) and the printed title are its own; build, PDF and CSV are
 * those of ../ach-transfer-details, exactly as legacy shared one loop and one designer.
 *
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildAchTransferByVendorData } from './build';
import { renderAchTransferByVendorCsv } from './csv';
import { renderAchTransferByVendorPdf } from './pdf';
import { query } from './query';

export const achTransferSummaryReport = defineReport({
	meta: {
		id: 'ach-transfer-summary',
		title: 'ACH Transfer Details By Vendor Report',
		category: 'Payments',
		description: 'ACH receipts with payer and instrument details ordered by vendor, with daily, per-vendor and report totals.',
		legacyName: 'ACH Transfer Details By Vendor Report',
		formats: ['pdf', 'csv'],
		status: 'ready',
	},
	// TODO(params): legacy also offered a receipt-number range instead of dates, and station (receipt
	// number suffix), receiver, department and location filters (printed as "Selected Department: …" /
	// "Selected Location: …" in the header). Only the date range is ported.
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildAchTransferByVendorData,
	summary: (data) => ({
		rows: data.receiptCount,
		totals: [
			{ label: 'ACH Total', value: data.reportTotal },
			...data.vendorReportTotals.map((v) => ({ label: v.vendor, value: v.amount })),
		],
	}),
	filename: ({ from, to }) => `ach-transfer-summary_${from}_${to}`,
	renderPdf: renderAchTransferByVendorPdf,
	renderCsv: renderAchTransferByVendorCsv,
});
