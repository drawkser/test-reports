import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { StationReceiverParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Date range plus the legacy screen filters. '' means "all". */
export type ScanReconParams = StationReceiverParams;

/** One recorded land-record item. Scan columns are NULL until gap:scan-log is closed. */
export interface ScanReconRow {
	ReceiptItemId: number;
	DocNo: string | null;
	Book: number | null;
	Page: number | null;
	/** "YYYY-MM-DD" */
	RecordedDay: string;
	/** "hh:mm:ss AM" */
	RecordedTime: string | null;
	RecordedPageCount: number | null;
	/** NXT IndexUnverifiedStatus: 0 Recorded, 1 Indexed, 2 ReKeyed, 3 Reviewed, 4 Reconciled, 5 Verified, 6 DocumentSplit. */
	LandRecordStatus: number | null;
	/** "YYYY-MM-DD" */
	ScanDay: string | null;
	ScanTime: string | null;
	ScannedPageCount: number | null;
	ScanErrors: string | null;
}

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to, station, receiver }: ScanReconParams): SqlValue[] {
	return [from, to, station, station, receiver, receiver];
}

export function fetchRows(conn: Connection, params: ScanReconParams): Promise<ScanReconRow[]> {
	return runReportQuery<ScanReconRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<ScanReconParams, ScanReconRow> = { sql, bind: bindParams, fetch: fetchRows };
