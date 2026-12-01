import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** One row of query.sql: one receipt with an ACH payment, its ACH total and vendor. */
export interface AchReceiptRow {
	ReceiptId: number;
	/** "YYYY-MM-DD" */
	ReceiptDay: string;
	ReceiptNumber: string;
	/** NULL only if the payment's vendor row is missing. */
	VendorName: string | null;
	/** DECIMAL as an exact string, e.g. "90.0000". Can be "0.0000". */
	AchAmount: string;
}

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to }: DateRangeParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: DateRangeParams): Promise<AchReceiptRow[]> {
	return runReportQuery<AchReceiptRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DateRangeParams, AchReceiptRow> = { sql, bind: bindParams, fetch: fetchRows };
