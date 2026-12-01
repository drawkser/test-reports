/**
 * Refund Report (legacy RPT_REFUND_REPORT): receipts where money was refunded to the customer:
 * who to send the refund to, address, amount, payment type and receipt total.
 *
 * Legacy data: procedure GetLedgerRefundReport, called by name with FromDate/ToDate only.
 * Legacy logic: CLedgerRefundReport.vb (manipulateData → build.ts). Layout: ADRRefundReport.
 * Legacy screen: ctlLedgerReports.vb `Case RPT_REFUND_REPORT` (its receipt range, station and receiver
 * inputs are ignored by the legacy class, so only the date range is offered here).
 * Gaps (data/gaps.json): legacy-procedures, refunds.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildRefundData } from './build';
import { renderRefundCsv } from './csv';
import { renderRefundPdf } from './pdf';
import { query } from './query';

export const refundReport = defineReport({
	meta: {
		id: 'refund-report',
		title: 'Refund Report',
		category: 'Payments',
		description: 'Lists receipts with refunds: receipt number, send-to name, address, refund amount, payment type and receipt total.',
		legacyName: 'Refund Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildRefundData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // legacy prints no totals
	filename: ({ from, to }) => `refund-report_${from}_${to}`,
	renderPdf: renderRefundPdf,
	renderCsv: renderRefundCsv,
});
