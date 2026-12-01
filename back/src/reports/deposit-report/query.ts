/** DRAFT. Params, the typed row of query.sql, and the legacy procedure arguments bound to its `?`s. */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** From / To receipt days plus the legacy Receiver filter ('' = all receivers). */
export type DepositReportParams = DateRangeParams & { receiver: string };

/**
 * One row of query.sql. TODO(procedure): placeholder columns until the procedure body is exported;
 * DECIMAL columns will arrive as exact strings (sum them with toUnits, never Number()).
 */
export interface DepositReportRow {
	/** placeholder: replace with the procedure's real result columns */
	Col1: string | null;
}

/** "2026-11-01" → "2026/11/01", the legacy VB6.Format(x, "yyyy/mm/dd") the procedure received. */
const legacyDate = (iso: string) => iso.replaceAll('-', '/');

/** The procedure's arguments in legacy order (FromDate, ToDate, inReceiver): one value per `?` of query.sql. */
export function bindParams({ from, to, receiver }: DepositReportParams): SqlValue[] {
	return [legacyDate(from), legacyDate(to), receiver];
}

export function fetchRows(conn: Connection, params: DepositReportParams): Promise<DepositReportRow[]> {
	return runReportQuery<DepositReportRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DepositReportParams, DepositReportRow> = { sql, bind: bindParams, fetch: fetchRows };
