/**
 * Daily Receipts - Personnel Ledger Report (legacy RPT_DAILY_PERSONNEL_RECEIPTS): the station report grouped by
 * receiver (the clerk who took the money) instead of workstation. Used to balance each employee's collections.
 * Legacy: CLedgerDailyReceiptsReport.vb (ReportType = drrPersonnel) + ADRLedgerDailyStationReceipts.
 * Gaps (data/gaps.json): refunds (same caveat as daily-station-receipts).
 * build.ts / pdf.ts / csv.ts reuse daily-station-receipts; only the query (filter + order) differs.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import {
	DATE_RANGE_PARAMS,
	DEPARTMENT_LOCATION_PARAMS,
	optionalText,
	parseDateRange,
	parseDepartmentLocation,
	RECEIVER_PARAM,
} from '../shared/params';
import { buildPersonnelReceiptsData } from './build';
import { renderPersonnelReceiptsCsv } from './csv';
import { renderPersonnelReceiptsPdf } from './pdf';
import { query, type PersonnelReceiptsParams } from './query';

function parseParams(body: unknown): PersonnelReceiptsParams | string {
	const range = parseDateRange(body);
	if (typeof range === 'string') return range;
	const deptLoc = parseDepartmentLocation(body);
	if (typeof deptLoc === 'string') return deptLoc;
	const { receiver } = (body ?? {}) as Record<string, unknown>;
	return { ...range, receiver: optionalText(receiver), ...deptLoc };
}

export const dailyPersonnelReceiptsReport = defineReport({
	meta: {
		id: 'daily-personnel-receipts',
		title: 'Daily Receipts - Personnel Ledger Report',
		category: 'Receipts',
		description: 'Lists receipt collections and payment totals grouped by personnel.',
		legacyName: 'Daily Receipts - Personnel Ledger Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: [...DATE_RANGE_PARAMS, RECEIVER_PARAM, ...DEPARTMENT_LOCATION_PARAMS],
	parseParams,
	query,
	build: buildPersonnelReceiptsData,
	summary: (data) => ({
		rows: data.receiptCount,
		totals: [
			{ label: 'Check Amount', value: data.combined.checkAmount },
			{ label: 'Cash Amount', value: data.combined.cashAmount },
			{ label: 'ACH Amount', value: data.combined.achAmount },
			{ label: 'Card Amount', value: data.combined.cardAmount },
			{ label: 'Escrow Amount', value: data.combined.escrowAmount },
		],
	}),
	filename: ({ from, to }) => `daily-personnel-receipts_${from}_${to}`,
	renderPdf: renderPersonnelReceiptsPdf,
	renderCsv: renderPersonnelReceiptsCsv,
});
