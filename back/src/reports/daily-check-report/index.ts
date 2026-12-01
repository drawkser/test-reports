/**
 * Daily Check Report (legacy RPT_RECEIPT_CHECKS): checks received in a receipt date range, with
 * daily totals and a report total. Legacy: CLedgerChecksReport.vb + ADRLedgerChecks. "By Date" mode only.
 *
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildDailyCheckData } from './build';
import { renderDailyCheckCsv } from './csv';
import { renderDailyCheckPdf } from './pdf';
import { query } from './query';

export const dailyCheckReport = defineReport({
	meta: {
		id: 'daily-check-report',
		title: 'Daily Check Report',
		category: 'Payments',
		description: 'Checks received in a receipt date range, with payer information, daily totals and a report total.',
		legacyName: 'Daily Check Report',
		formats: ['pdf', 'csv'],
		status: 'ready',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildDailyCheckData,
	summary: (data) => ({ rows: data.checkCount, totals: [{ label: 'Check Total', value: data.reportTotal }] }),
	filename: ({ from, to }) => `daily-check-report_${from}_${to}`,
	renderPdf: renderDailyCheckPdf,
	renderCsv: renderDailyCheckCsv,
});
