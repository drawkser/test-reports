/** DRAFT. The typed row of query.sql and the GetLedgerRefundReport arguments bound to its `?`s. */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** One row as GetLedgerRefundReport returns it (column names are the procedure's, casing included). */
export interface RefundRow {
	ReceiptNumber: string | null;
	RefundName: string | null;
	refundAddress: string | null;
	/** DECIMAL as an exact string. */
	Refund: string | null;
	paymenttype: string | null;
	ReceiptTotal: string | null;
}

/** "2026-11-01" → "2026/11/01", the legacy VB6.Format(x, "yyyy/mm/dd") the procedure received. */
const legacyDate = (iso: string) => iso.replaceAll('-', '/');

/** FromDate, ToDate: one value per `?` of query.sql. */
export function bindParams({ from, to }: DateRangeParams): SqlValue[] {
	return [legacyDate(from), legacyDate(to)];
}

export function fetchRows(conn: Connection, params: DateRangeParams): Promise<RefundRow[]> {
	return runReportQuery<RefundRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DateRangeParams, RefundRow> = { sql, bind: bindParams, fetch: fetchRows };
