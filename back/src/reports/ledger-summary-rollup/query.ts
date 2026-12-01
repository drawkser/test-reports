import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { LedgerSummaryRow } from '../ledger-summary/query';
import type { StationReceiverParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Date range plus the legacy roll-up screen filters ('' = all). No department / location in legacy. */
export type LedgerRollupParams = StationReceiverParams;

/** Values for the `?` placeholders of query.sql, in order (the filter block once per UNION part). */
export function bindParams({ from, to, station, receiver }: LedgerRollupParams): SqlValue[] {
	const filters = [from, to, station, station, receiver, receiver];
	return [...filters, ...filters];
}

/** Rows have the same shape as ledger-summary's (same SELECT list). */
export function fetchRows(conn: Connection, params: LedgerRollupParams): Promise<LedgerSummaryRow[]> {
	return runReportQuery<LedgerSummaryRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<LedgerRollupParams, LedgerSummaryRow> = { sql, bind: bindParams, fetch: fetchRows };
