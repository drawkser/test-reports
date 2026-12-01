/** DRAFT. Params, the typed row of query.sql, and the legacy procedure arguments bound to its `?`s. */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

export type LedgerDocumentFlowParams = DateRangeParams;

/**
 * One row of query.sql. TODO(procedure): placeholder columns until the procedure body is exported;
 * DECIMAL columns will arrive as exact strings (sum them with toUnits, never Number()).
 */
export interface LedgerDocumentFlowRow {
	/** row label (received/return method or workflow stage) */
	Col1: string | null;
	/** placeholder: one column per period/method from DataFlowReport */
	Col2: string | null;
}

/** "2026-11-01" → "2026/11/01", the legacy VB6.Format(x, "yyyy/mm/dd") the procedure received. */
const legacyDate = (iso: string) => iso.replaceAll('-', '/');

/** The procedure's arguments in legacy order (FromDate, ToDate): one value per `?` of query.sql. */
export function bindParams({ from, to }: LedgerDocumentFlowParams): SqlValue[] {
	return [legacyDate(from), legacyDate(to)];
}

export function fetchRows(conn: Connection, params: LedgerDocumentFlowParams): Promise<LedgerDocumentFlowRow[]> {
	return runReportQuery<LedgerDocumentFlowRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<LedgerDocumentFlowParams, LedgerDocumentFlowRow> = { sql, bind: bindParams, fetch: fetchRows };
