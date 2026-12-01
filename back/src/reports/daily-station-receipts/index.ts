/**
 * Daily Receipts - Station Ledger Report (legacy RPT_DAILY_STATION_RECEIPTS): receipts of a date range grouped
 * by workstation, with check count and check / cash / ACH / card / escrow amounts per receipt, a total per
 * station and combined totals. Used to balance each cash drawer at close of day.
 * Legacy: CLedgerDailyReceiptsReport.vb (ReportType = drrStation) + ADRLedgerDailyStationReceipts.
 * Gaps (data/gaps.json): refunds (the cash column treats the legacy refund amount as 0; exact for NXT-created receipts).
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
	STATION_PARAM,
} from '../shared/params';
import { buildDailyReceiptsData } from './build';
import { renderDailyReceiptsCsv } from './csv';
import { renderDailyReceiptsPdf } from './pdf';
import { query, type StationReceiptsParams } from './query';

function parseParams(body: unknown): StationReceiptsParams | string {
	const range = parseDateRange(body);
	if (typeof range === 'string') return range;
	const deptLoc = parseDepartmentLocation(body);
	if (typeof deptLoc === 'string') return deptLoc;
	const { station } = (body ?? {}) as Record<string, unknown>;
	return { ...range, station: optionalText(station), ...deptLoc };
}

export const dailyStationReceiptsReport = defineReport({
	meta: {
		id: 'daily-station-receipts',
		title: 'Daily Receipts - Station Ledger Report',
		category: 'Receipts',
		description: 'Lists receipt collections and payment totals grouped by workstation.',
		legacyName: 'Daily Receipts - Station Ledger Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: [...DATE_RANGE_PARAMS, STATION_PARAM, ...DEPARTMENT_LOCATION_PARAMS],
	parseParams,
	query,
	build: buildDailyReceiptsData,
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
	filename: ({ from, to }) => `daily-station-receipts_${from}_${to}`,
	renderPdf: renderDailyReceiptsPdf,
	renderCsv: renderDailyReceiptsCsv,
});
