/**
 * Ledger Detail Report (legacy RPT_LEDGER_DETAIL): the clerk's full cashiering ledger. Every receipt (number, date,
 * receiver, payer, address, cash/check/ACH/card/escrow/change, total) with its checks and card payments, then its
 * items (code, book/page, doc no, time, line total and fee breakdown); per day the fee-type totals, a VOIDED ITEMS
 * section and the daily totals; report totals at the end. Used by finance / bookkeeping to balance the day.
 * Legacy: CWVDetailedLedgerReport.vb (class CLedgerWVDetailedReport) + CLedgerWVDetailedReportItem.vb
 * + CDalLedger.LoadLedgerDetailReportItems + ADRLedgerDetailedReport (ADRLedgerDetailedReport_Refund for Orange).
 * Gaps (data/gaps.json): item-void (VOIDED ITEMS section), refunds (Orange), vital-fees, state-fees, hunt-fish-licenses,
 * doctype-recvcode. NC quick win: land-record and no-book items are complete.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import {
	DATE_RANGE_PARAMS,
	DEPARTMENT_LOCATION_PARAMS,
	parseDepartmentLocation,
	parseStationReceiverParams,
	STATION_RECEIVER_PARAMS,
} from '../shared/params';
import { buildLedgerDetailData } from './build';
import { renderLedgerDetailCsv } from './csv';
import { renderLedgerDetailPdf } from './pdf';
import { query, type LedgerDetailParams } from './query';

function parseParams(body: unknown): LedgerDetailParams | string {
	const base = parseStationReceiverParams(body);
	if (typeof base === 'string') return base;
	const deptLoc = parseDepartmentLocation(body);
	if (typeof deptLoc === 'string') return deptLoc;
	return { ...base, ...deptLoc };
}

export const ledgerDetailReport = defineReport({
	meta: {
		id: 'ledger-detail',
		title: 'Ledger Detail Report',
		category: 'Ledger',
		description: 'Lists receipt headers and receipt items with payment methods, fees, voided lines and totals.',
		legacyName: 'Ledger Detail Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: [...DATE_RANGE_PARAMS, ...STATION_RECEIVER_PARAMS, ...DEPARTMENT_LOCATION_PARAMS],
	parseParams,
	query,
	build: buildLedgerDetailData,
	summary: (data) => ({ rows: data.itemCount, totals: [{ label: 'Report Line Total', value: data.reportLineTotal }] }),
	filename: ({ from, to }) => `ledger-detail_${from}_${to}`,
	renderPdf: renderLedgerDetailPdf,
	renderCsv: renderLedgerDetailCsv,
});
