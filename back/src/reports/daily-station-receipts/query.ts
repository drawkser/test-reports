import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Date range plus the legacy screen filters. '' means "all" for every filter. */
export type StationReceiptsParams = DateRangeParams & { station: string; department: string; location: string };

/**
 * One receipt with its tender totals. Shared with daily-personnel-receipts, whose query returns the same columns.
 * DECIMAL columns arrive as exact strings (e.g. "123.4500").
 */
export interface DailyReceiptRow {
	ReceiptId: number;
	ReceiptNumber: string;
	/** "YYYY-MM-DD" */
	ReceiptDay: string;
	/** "hh:mm:ss AM" */
	ReceiptTime: string;
	/** Text after '-' in the receipt number (legacy stationid). */
	StationId: string;
	ReceiverName: string | null;
	Customer: string | null;
	ReceiptTotal: string | null;
	ChangeDue: string | null;
	CheckCount: number;
	CheckAmount: string;
	CashAmount: string;
	AchAmount: string;
	CardAmount: string;
	EscrowAmount: string;
	/** Always NULL until gap:refunds is closed. */
	Refund: string | null;
}

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to, station, department, location }: StationReceiptsParams): SqlValue[] {
	return [from, to, station, station, department, department, location, location];
}

export function fetchRows(conn: Connection, params: StationReceiptsParams): Promise<DailyReceiptRow[]> {
	return runReportQuery<DailyReceiptRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<StationReceiptsParams, DailyReceiptRow> = { sql, bind: bindParams, fetch: fetchRows };
