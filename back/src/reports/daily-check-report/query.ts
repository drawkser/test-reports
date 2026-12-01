import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** One row of query.sql: a receipt joined to one of its checks (check columns NULL when it has none). */
export interface ReceiptCheckRow {
	ReceiptId: number;
	/** "YYYY-MM-DD" */
	ReceiptDay: string;
	ReceiptNumber: string;
	Payer: string;
	Line1: string;
	Line2: string;
	PaymentId: number | null;
	CheckNumber: string | null;
	/** DECIMAL as an exact string, e.g. "250.0000". */
	Amount: string | null;
}

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to }: DateRangeParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: DateRangeParams): Promise<ReceiptCheckRow[]> {
	return runReportQuery<ReceiptCheckRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DateRangeParams, ReceiptCheckRow> = { sql, bind: bindParams, fetch: fetchRows };
