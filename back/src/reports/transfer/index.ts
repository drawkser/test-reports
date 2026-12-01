/**
 * Transfer Report (legacy RPT_TRANSFER): WV-style property transfer list sent to the county assessor. Per recorded
 * document with additional index data: date, district, map, parcel, book/page, character of interest conveyed,
 * original quantity, part conveyed, exceptions/reservations, remarks, and grantor/grantee names.
 * Legacy: CLedgerTransferReport.vb + CDalLedger.LoadLedgerTransferReportItems + ADRTransferReport.
 * Gaps (data/gaps.json): party-annotations (statuses of migrated parties).
 * TODO(verify): legacy refuses to run for NC counties ("Transfer report not implemented for NC"); decide whether
 *   to hide this report for NC installations.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseStationReceiverParams, STATION_RECEIVER_PARAMS } from '../shared/params';
import { buildTransferData } from './build';
import { renderTransferCsv } from './csv';
import { renderTransferPdf } from './pdf';
import { query } from './query';

export const transferReport = defineReport({
	meta: {
		id: 'transfer',
		title: 'Transfer Report',
		category: 'Land Records',
		description: 'Lists land transfers with parcel identifiers, conveyance details and grantor and grantee names.',
		legacyName: 'Transfer Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: [...DATE_RANGE_PARAMS, ...STATION_RECEIVER_PARAMS],
	parseParams: parseStationReceiverParams,
	query,
	build: buildTransferData,
	summary: (data) => ({ rows: data.items.length, totals: [] }),
	filename: ({ from, to }) => `transfer_${from}_${to}`,
	renderPdf: renderTransferPdf,
	renderCsv: renderTransferCsv,
});
