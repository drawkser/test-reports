/**
 * Deposit Report - Orange County (legacy RPT_DEPOSIT_REPORT_ORANGE, catalog id 36): Orange County's version of the deposit report.
 *
 * Legacy data: catalog procedure for report id 36 (run `CALL GetCCSReports();` to get its SPName).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_DEPOSIT_REPORT (swapped to id 36 when CountyName = "Orange")`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): report-catalog, legacy-procedures.
 * Orange County only: chosen automatically instead of deposit-report when the county name is "Orange". Not used by Gaston, NC.
 * Variant of ../deposit-report: reuses its params (DEPOSIT_PARAMS, parseDepositParams).
 *
 * TODO(params): the legacy screen also had a "By Transaction ID" mode that sends raw legacy receipt-item IDs in FromDate/ToDate. Legacy ReceiptItemIDs are not NXT RcvReceiptItems.Id: map them or drop the mode (ask the business). Only "By Date" is ported.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DEPOSIT_PARAMS, parseDepositParams } from '../deposit-report/index';
import { buildDepositReportOrangeData } from './build';
import { renderDepositReportOrangeCsv } from './csv';
import { renderDepositReportOrangePdf } from './pdf';
import { query } from './query';

export const depositReportOrangeReport = defineReport({
	meta: {
		id: 'deposit-report-orange',
		title: 'Deposit Report - Orange County',
		category: 'County-specific',
		description: 'Orange County variant of the Deposit Report (bank deposit totals by date/receipt range and receiver). (Orange)',
		legacyName: 'Deposit Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DEPOSIT_PARAMS,
	parseParams: parseDepositParams,
	query,
	build: buildDepositReportOrangeData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `deposit-report-orange_${from}_${to}`,
	renderPdf: renderDepositReportOrangePdf,
	renderCsv: renderDepositReportOrangeCsv,
});
