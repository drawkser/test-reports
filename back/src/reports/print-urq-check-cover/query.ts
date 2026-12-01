import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** The leader page has no parameters. */
export type CheckLeaderParams = Record<string, never>;

/** The text encoded in the QR code. */
export interface CheckLeaderRow {
	LeaderText: string;
}

export function bindParams(_params: CheckLeaderParams): SqlValue[] {
	return [];
}

export function fetchRows(conn: Connection, params: CheckLeaderParams): Promise<CheckLeaderRow[]> {
	return runReportQuery<CheckLeaderRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<CheckLeaderParams, CheckLeaderRow> = { sql, bind: bindParams, fetch: fetchRows };
