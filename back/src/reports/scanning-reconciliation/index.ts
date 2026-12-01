/**
 * Scanning Reconciliation Report (legacy RPT_SCANNING_RECONCILIATION): every recorded land document in a range
 * with doc no, book/page, recording date/time, recorded page count, index status and its latest scan (date/time,
 * scanned page count, errors), plus document and page totals. Used to find documents not scanned or scanned with
 * the wrong page count. Legacy: CLedgerScanningReconciliationReport.vb + CDalLedger.GetScanningReconciliationReportItems
 * + ADRLedgerScanRecon.
 * Gaps (data/gaps.json): scan-log (no scan history in NXT: the scan columns print blank).
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseStationReceiverParams, STATION_RECEIVER_PARAMS } from '../shared/params';
import { buildScanReconData } from './build';
import { renderScanReconCsv } from './csv';
import { renderScanReconPdf } from './pdf';
import { query } from './query';

export const scanningReconciliationReport = defineReport({
	meta: {
		id: 'scanning-reconciliation',
		title: 'Scanning Reconciliation Report',
		category: 'Indexing',
		description: 'Compares recorded and scanned page counts and flags missing scans, scan errors or indexing status.',
		legacyName: 'Scanning Reconciliation Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: [...DATE_RANGE_PARAMS, ...STATION_RECEIVER_PARAMS],
	parseParams: parseStationReceiverParams,
	query,
	build: buildScanReconData,
	summary: (data) => ({
		rows: data.lines.length,
		totals: [
			{ label: 'Recorded Pages', value: data.totals.recordedPages },
			{ label: 'Scanned Pages', value: data.totals.scannedPages },
		],
	}),
	filename: ({ from, to }) => `scanning-reconciliation_${from}_${to}`,
	renderPdf: renderScanReconPdf,
	renderCsv: renderScanReconCsv,
});
