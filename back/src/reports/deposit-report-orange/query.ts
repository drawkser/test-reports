/** DRAFT. Params, the typed row of query.sql, and the legacy procedure arguments bound to its `?`s. */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DepositReportParams } from '../deposit-report/query';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Same inputs as the Deposit Report. */
export type DepositReportOrangeParams = DepositReportParams;

/**
 * One row of query.sql. TODO(procedure): placeholder columns until the procedure body is exported;
 * DECIMAL columns will arrive as exact strings (sum them with toUnits, never Number()).
 */
export interface DepositReportOrangeRow {
	/** placeholder: replace with the procedure's real result columns */
	Col1: string | null;
}

/** "2026-11-01" → "2026/11/01", the legacy VB6.Format(x, "yyyy/mm/dd") the procedure received. */
const legacyDate = (iso: string) => iso.replaceAll('-', '/');

/** The procedure's arguments in legacy order (FromDate, ToDate, inReceiver): one value per `?` of query.sql. */
export function bindParams({ from, to, receiver }: DepositReportOrangeParams): SqlValue[] {
	return [legacyDate(from), legacyDate(to), receiver];
}

export function fetchRows(conn: Connection, params: DepositReportOrangeParams): Promise<DepositReportOrangeRow[]> {
	return runReportQuery<DepositReportOrangeRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DepositReportOrangeParams, DepositReportOrangeRow> = { sql, bind: bindParams, fetch: fetchRows };
