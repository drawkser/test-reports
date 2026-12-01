/**
 * Export Deposit Data For Finance (legacy RPT_MUNIS_REPORT_ORANGE): Exports deposit data for a date range to an Excel file for Orange County's MUNIS finance system; not a printed report.
 *
 * Legacy data: procedure Get_OrangeMUNISReport, called by name (not through the catalog).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_MUNIS_REPORT_ORANGE`.
 * Legacy layout: none (file export).
 * Gaps (data/gaps.json): legacy-procedures.
 * Not a printed report: legacy wrote the raw result table to Desktop\RODDeposit<yyyymmdd>.xls (CSV fallback) for the MUNIS finance system. Here it is a CSV download with the same columns (formats: csv).
 * Orange County only (LedgerReportsEnabled.OrangeMUNIS). Not used by Gaston, NC.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildMunisReportOrangeData } from './build';
import { renderMunisReportOrangeCsv } from './csv';
import { renderMunisReportOrangePdf } from './pdf';
import { query } from './query';

export const munisReportOrangeReport = defineReport({
	meta: {
		id: 'munis-report-orange',
		title: 'Export Deposit Data For Finance',
		category: 'County-specific',
		description: 'Exports Orange County deposit data to an Excel/CSV file on the desktop for the MUNIS finance system. (Orange)',
		legacyName: 'Export Deposit Data For Finance',
		formats: ['csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildMunisReportOrangeData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `munis-report-orange_${from}_${to}`,
	renderPdf: renderMunisReportOrangePdf,
	renderCsv: renderMunisReportOrangeCsv,
});
