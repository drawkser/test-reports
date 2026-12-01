/**
 * Grantee Report (legacy RPT_GRANTEE): Kentucky grantee book. Per recording date and book type, each recorded
 * instrument with grantee, instrument, book, page range, page count, transfer tax and the KY fee split (clerk fee,
 * paid flag, postage, state fee, document storage, housing fund), with book, date and report totals.
 * Legacy: CLedgerPikeKyGranteeReport.vb (class CLedgerGranteeReport) + CLedgerGranteeReportItem.vb
 * + CDalLedger.LoadLedgerGranteeReportItems + ADRLedgerPikeKYGranteeReport.
 * Gaps (data/gaps.json): state-fees (the KY fee columns print blank; KY-only report).
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseStationReceiverParams, STATION_RECEIVER_PARAMS } from '../shared/params';
import { buildGranteeData } from './build';
import { renderGranteeCsv } from './csv';
import { renderGranteePdf } from './pdf';
import { query } from './query';

export const granteeReport = defineReport({
	meta: {
		id: 'grantee',
		title: 'Grantee Report',
		category: 'Land Records',
		description: 'Lists recorded instruments by book with party names, page ranges, transfer tax and recording fees.',
		legacyName: 'Grantee Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: [...DATE_RANGE_PARAMS, ...STATION_RECEIVER_PARAMS],
	parseParams: parseStationReceiverParams,
	query,
	build: buildGranteeData,
	summary: (data) => ({
		rows: data.itemCount,
		totals: [
			{ label: 'Doc Tax', value: data.reportTotals.tax },
			{ label: 'Clerk Fee', value: data.reportTotals.clerkFee },
			{ label: 'State Fee', value: data.reportTotals.stateFee },
		],
	}),
	filename: ({ from, to }) => `grantee_${from}_${to}`,
	renderPdf: renderGranteePdf,
	renderCsv: renderGranteeCsv,
});
