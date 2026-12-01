import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** One row of query.sql. DECIMAL columns arrive as exact strings (e.g. "123.4500"). */
export interface LandTransferItemRow {
	ReceiptNumber: string;
	DocNo: string;
	Book: number | null;
	Page: number | null;
	LandTransferFee: string;
	ExciseTax: string;
}

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to }: DateRangeParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: DateRangeParams): Promise<LandTransferItemRow[]> {
	return runReportQuery<LandTransferItemRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DateRangeParams, LandTransferItemRow> = { sql, bind: bindParams, fetch: fetchRows };
