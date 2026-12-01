import type { Connection } from 'mysql2/promise';
import type { DailyReceiptRow } from '../daily-station-receipts/query';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Date range plus the legacy screen filters. '' means "all" for every filter. */
export type PersonnelReceiptsParams = DateRangeParams & { receiver: string; department: string; location: string };

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to, receiver, department, location }: PersonnelReceiptsParams): SqlValue[] {
	return [from, to, receiver, receiver, department, department, location, location];
}

/** Rows have the same shape as the station report's (same SELECT list). */
export function fetchRows(conn: Connection, params: PersonnelReceiptsParams): Promise<DailyReceiptRow[]> {
	return runReportQuery<DailyReceiptRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<PersonnelReceiptsParams, DailyReceiptRow> = { sql, bind: bindParams, fetch: fetchRows };
