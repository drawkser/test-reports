/**
 * Scanning Reconciliation: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerScanningReconciliationReport.vb manipulate() (+ the index status from
 * CDalLedger.GetScanningReconciliationReportItems): one line per recorded document, then a blank line and
 * "Total Docs:", "Total Recorded Pages:", "Total Scanned Pages:".
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { DateRangeParams } from '../shared/params';
import type { ScanReconRow } from './query';

export interface ScanReconLine {
	/** Legacy txtFlag: created by the layout but never filled. */
	flag: string;
	docNo: string;
	book: string;
	page: string;
	/** "mm/dd/yyyy hh:mm:ss AM" */
	recordedDate: string;
	recordedPageCount: string;
	indexStatus: string;
	scanDate: string;
	scannedPageCount: string;
	scanErrors: string;
}

export interface ScanReconData {
	header: ReportHeader;
	lines: ScanReconLine[];
	totals: { docs: string; recordedPages: string; scannedPages: string };
}

/** Legacy lblRange: "mm/dd/yyyy to mm/dd/yyyy". */
export function rangeLine({ from, to }: DateRangeParams): string {
	return `${usDate(from)} to ${usDate(to)}`;
}

const VERIFIED = 5;
const RECORDED = 0;

/**
 * Legacy: in IndexUnverified → "Unverified"; in Index1 → "Verified"; neither → "Not Indexed".
 * NXT keeps both in LandRecords: no record or still Recorded → not indexed yet; Verified → Verified.
 */
function indexStatus(status: number | null): string {
	if (status === null || status === RECORDED) return 'Not Indexed';
	return status === VERIFIED ? 'Verified' : 'Unverified';
}

const text = (v: string | number | null) => (v == null ? '' : String(v));

export function buildScanReconData(rows: ScanReconRow[], params: DateRangeParams, ctx: BuildContext): ScanReconData {
	let recordedPages = 0; // legacy lngRecordedPageCount
	let scannedPages = 0; // legacy lngScanPageCount
	const lines = rows.map((row): ScanReconLine => {
		recordedPages += row.RecordedPageCount ?? 0;
		scannedPages += row.ScannedPageCount ?? 0;
		return {
			flag: '',
			docNo: text(row.DocNo),
			book: text(row.Book),
			page: text(row.Page),
			recordedDate: `${usDate(row.RecordedDay)} ${row.RecordedTime ?? ''}`.trim(),
			recordedPageCount: text(row.RecordedPageCount),
			indexStatus: indexStatus(row.LandRecordStatus),
			// TODO(data, gap:scan-log): always blank until NXT records scans.
			scanDate: row.ScanDay ? `${usDate(row.ScanDay)} ${row.ScanTime ?? ''}`.trim() : '',
			scannedPageCount: text(row.ScannedPageCount),
			scanErrors: text(row.ScanErrors),
		};
	});
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines,
		totals: { docs: String(rows.length), recordedPages: String(recordedPages), scannedPages: String(scannedPages) },
	};
}
