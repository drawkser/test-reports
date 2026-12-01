import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { GranteeItemRow, GranteeParams } from '../grantee/query';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Grantee filters plus a comma-separated list of BookTypes.BookName ('' = all book types). */
export type PikeGranteeParams = GranteeParams & { bookTypes: string };

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to, station, receiver, bookTypes }: PikeGranteeParams): SqlValue[] {
	return [from, to, station, station, receiver, receiver, bookTypes, bookTypes];
}

/** Rows have the same shape as the Grantee report's (same SELECT list). */
export function fetchRows(conn: Connection, params: PikeGranteeParams): Promise<GranteeItemRow[]> {
	return runReportQuery<GranteeItemRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<PikeGranteeParams, GranteeItemRow> = { sql, bind: bindParams, fetch: fetchRows };
