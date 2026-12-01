/**
 * Daily Land Transfer Collections: land transfer fees and excise tax collected on land-record
 * receipt items. Legacy: CLedgerLandTransferCollReport.vb + ADRLedgerDailyLandTransferCollections.
 *
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildLandTransferData } from './build';
import { renderLandTransferCsv } from './csv';
import { renderLandTransferPdf } from './pdf';
import { query } from './query';

export const dailyLandTransferCollections = defineReport({
	meta: {
		id: 'daily-land-transfer-collections',
		title: 'Daily Land Transfer Collections',
		category: 'Ledger',
		description: 'Land transfer fees and excise tax collected on land-record receipt items in a receipt date range.',
		legacyName: 'Daily Land Transfer Collections',
		formats: ['pdf', 'csv'],
		status: 'ready',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildLandTransferData,
	summary: (data) => ({
		rows: data.lines.length,
		totals: [
			{ label: 'Land Transfer Fee', value: data.totals.landTransferFee },
			{ label: 'Excise Tax', value: data.totals.exciseTax },
		],
	}),
	filename: ({ from, to }) => `daily-land-transfer-collections_${from}_${to}`,
	renderPdf: renderLandTransferPdf,
	renderCsv: renderLandTransferCsv,
});
