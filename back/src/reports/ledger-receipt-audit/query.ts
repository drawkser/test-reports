/** DRAFT. Params, the typed row of query.sql, and the legacy procedure arguments bound to its `?`s. */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

export type LedgerReceiptAuditParams = DateRangeParams;

/**
 * One row of query.sql. TODO(procedure): placeholder columns until the procedure body is exported;
 * DECIMAL columns will arrive as exact strings (sum them with toUnits, never Number()).
 */
export interface LedgerReceiptAuditRow {
	/** used by the legacy spacing step (AddSpacingReceiptAuditReport) */
	ReceiptNumber: string | null;
	/** placeholder: replace with the procedure's real result columns */
	Col1: string | null;
}

/** "2026-11-01" → "2026/11/01", the legacy VB6.Format(x, "yyyy/mm/dd") the procedure received. */
const legacyDate = (iso: string) => iso.replaceAll('-', '/');

/** The procedure's arguments in legacy order (FromDate, ToDate): one value per `?` of query.sql. */
export function bindParams({ from, to }: LedgerReceiptAuditParams): SqlValue[] {
	return [legacyDate(from), legacyDate(to)];
}

export function fetchRows(conn: Connection, params: LedgerReceiptAuditParams): Promise<LedgerReceiptAuditRow[]> {
	return runReportQuery<LedgerReceiptAuditRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<LedgerReceiptAuditParams, LedgerReceiptAuditRow> = { sql, bind: bindParams, fetch: fetchRows };
