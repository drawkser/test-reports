/**
 * Hunting And Fishing Report (legacy RPT_HUNT_FISH): WV/KY hunting & fishing license and stamp sales per code, with
 * fees, counts and totals. Used by counties that act as DNR license agents to remit to the state.
 * Legacy: CHFSummaryReport.vb + CDALHuntFish.LoadSummaryHFReportData + ADRHFSummary.
 * Gaps (data/gaps.json): hunt-fish-licenses (NXT has no license/stamp sales; the query is a no-rows placeholder).
 * Ask the business first whether any NXT county still sells licenses; if not, retire it.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseStationReceiverParams, STATION_RECEIVER_PARAMS } from '../shared/params';
import { buildHuntFishData } from './build';
import { renderHuntFishCsv } from './csv';
import { renderHuntFishPdf } from './pdf';
import { query } from './query';

export const huntFishReport = defineReport({
	meta: {
		id: 'hunt-fish',
		title: 'Hunting And Fishing Report',
		category: 'County-specific',
		description: 'Summarizes quantities and fees by hunting or fishing license and stamp code.',
		legacyName: 'Hunting And Fishing Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: [...DATE_RANGE_PARAMS, ...STATION_RECEIVER_PARAMS],
	parseParams: parseStationReceiverParams,
	query,
	build: buildHuntFishData,
	summary: (data) => ({
		rows: data.licenses.lines.length + data.stamps.lines.length,
		totals: [
			{ label: 'Licenses', value: data.licenses.totalFees },
			{ label: 'Stamps', value: data.stamps.totalFees },
			{ label: 'Report Total', value: data.reportTotal },
		],
	}),
	filename: ({ from, to }) => `hunt-fish_${from}_${to}`,
	renderPdf: renderHuntFishPdf,
	renderCsv: renderHuntFishCsv,
});
