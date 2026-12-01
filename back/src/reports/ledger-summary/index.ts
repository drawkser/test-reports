/**
 * Ledger Summary Report (legacy RPT_LEDGER_SUMMARY): per book category, receipt day and instrument code, the count,
 * line total and fee/fund allocation columns, with daily, category and report totals, per-fee-type totals and the
 * payment-type totals. Used by finance staff for the daily fund distribution.
 * Legacy: CLedgerReportSummary.vb (class CLedgerSummaryReport, Generate) + CDalLedger.LoadSummaryLedgerReportItems
 * + ADRLedgerSummaryReport (ADRLedgerSummaryReportWV for WV).
 * Gaps (data/gaps.json): vital-fees, state-fees, hunt-fish-licenses, doctype-recvcode. NC quick win: land records, no-book
 * and escrow credit are complete in NXT; vital-record / marriage fee splits are not.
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
import { buildLedgerSummaryData } from './build';
import { renderLedgerSummaryCsv } from './csv';
import { renderLedgerSummaryPdf } from './pdf';
import { query, type LedgerSummaryParams } from './query';

function parseParams(body: unknown): LedgerSummaryParams | string {
	const base = parseStationReceiverParams(body);
	if (typeof base === 'string') return base;
	const deptLoc = parseDepartmentLocation(body);
	if (typeof deptLoc === 'string') return deptLoc;
	return { ...base, ...deptLoc };
}

export const ledgerSummaryReport = defineReport({
	meta: {
		id: 'ledger-summary',
		title: 'Ledger Summary Report',
		category: 'Ledger',
		description: 'Summarizes instrument counts and allocated fees by recording date and document code.',
		legacyName: 'Ledger Summary Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: [...DATE_RANGE_PARAMS, ...STATION_RECEIVER_PARAMS, ...DEPARTMENT_LOCATION_PARAMS],
	parseParams,
	query,
	build: buildLedgerSummaryData,
	summary: (data) => ({ rows: data.itemCount, totals: [{ label: 'Report Total', value: data.reportLineTotal }] }),
	filename: ({ from, to }) => `ledger-summary_${from}_${to}`,
	renderPdf: renderLedgerSummaryPdf,
	renderCsv: renderLedgerSummaryCsv,
});
