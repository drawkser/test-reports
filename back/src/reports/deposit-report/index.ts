/**
 * Deposit Report (legacy RPT_DEPOSIT_REPORT, catalog id 23): Deposit summary for a period (optionally one receiver) that the office uses to prepare the bank deposit.
 *
 * Legacy data: catalog procedure for report id 23 (run `CALL GetCCSReports();` to get its SPName).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_DEPOSIT_REPORT`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): report-catalog, legacy-procedures.
 * Orange County runs catalog id 36 instead (deposit-report-orange); every other county, Gaston included, runs id 23.
 * Check LedgerReportsEnabled.DepositReport in the county legacy DB first: 0 means the county never used it.
 *
 * TODO(params): the legacy screen also had a "By Transaction ID" mode that sends raw legacy receipt-item IDs in FromDate/ToDate. Legacy ReceiptItemIDs are not NXT RcvReceiptItems.Id: map them or drop the mode (ask the business). Only "By Date" is ported.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import type { ParamDef } from '../types';
import { buildDepositReportData } from './build';
import { renderDepositReportCsv } from './csv';
import { renderDepositReportPdf } from './pdf';
import { query, type DepositReportParams } from './query';

/** From / To plus the legacy Receiver box (also used by deposit-report-orange). */
export const DEPOSIT_PARAMS: ParamDef[] = [
	...DATE_RANGE_PARAMS,
	// TODO(params): legacy shows a pick list of receivers ("ALL RECEIVERS" + users); free text for now.
	{ name: 'receiver', label: 'Receiver', type: 'text', required: false, description: 'Receiver user name (empty = all receivers)' },
];

export function parseDepositParams(body: unknown): DepositReportParams | string {
	const range = parseDateRange(body);
	if (typeof range === 'string') return range;
	const { receiver = '' } = (body ?? {}) as Record<string, unknown>;
	if (typeof receiver !== 'string') return '`receiver` must be text';
	return { ...range, receiver: receiver.trim() };
}

export const depositReport = defineReport({
	meta: {
		id: 'deposit-report',
		title: 'Deposit Report',
		category: 'Payments',
		description: 'Displays the configured deposit report for the selected date or transaction range and receiver.',
		legacyName: 'Deposit Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DEPOSIT_PARAMS,
	parseParams: parseDepositParams,
	query,
	build: buildDepositReportData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `deposit-report_${from}_${to}`,
	renderPdf: renderDepositReportPdf,
	renderCsv: renderDepositReportCsv,
});
