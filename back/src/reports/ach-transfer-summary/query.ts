import type { Connection } from 'mysql2/promise';
import type { AchTransferItemRow } from '../ach-transfer-details/query';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** One row of query.sql: same columns as the ACH Transfer Details query, only the order differs. */
export type { AchTransferItemRow };

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to }: DateRangeParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: DateRangeParams): Promise<AchTransferItemRow[]> {
	return runReportQuery<AchTransferItemRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DateRangeParams, AchTransferItemRow> = { sql, bind: bindParams, fetch: fetchRows };
