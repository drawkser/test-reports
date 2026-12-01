/**
 * Deed Of Conveyance Report (legacy RPT_DEEDOFCONVEYANCE): deeds (Kind = DEED) dated in a range with doc no,
 * book/page, description, every grantor and grantee with status, the valuation entered at the counter and a
 * valuation total. Used by the tax assessor / county finance to track property transfers.
 * Legacy: CLedgerDeedConveyanceReport.vb + CDalLedger.LoadLedgerDeedOfConveyanceReportItems + ADRLedgerDeedOfConveyance.
 * Gaps (data/gaps.json): party-annotations (statuses of migrated parties).
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseStationReceiverParams, STATION_RECEIVER_PARAMS } from '../shared/params';
import { buildDeedOfConveyanceData } from './build';
import { renderDeedOfConveyanceCsv } from './csv';
import { renderDeedOfConveyancePdf } from './pdf';
import { query } from './query';

export const deedOfConveyanceReport = defineReport({
	meta: {
		id: 'deedofconveyance',
		title: 'Deed Of Conveyance Report',
		category: 'Land Records',
		description: 'Lists deeds, grantors and grantees, and totals their recorded valuations.',
		legacyName: 'Deed Of Conveyance Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: [...DATE_RANGE_PARAMS, ...STATION_RECEIVER_PARAMS],
	parseParams: parseStationReceiverParams,
	query,
	build: buildDeedOfConveyanceData,
	summary: (data) => ({ rows: data.deeds.length, totals: [{ label: 'Valuation Total', value: data.valuationTotal }] }),
	filename: ({ from, to }) => `deedofconveyance_${from}_${to}`,
	renderPdf: renderDeedOfConveyancePdf,
	renderCsv: renderDeedOfConveyanceCsv,
});
