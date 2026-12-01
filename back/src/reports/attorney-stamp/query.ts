/** DRAFT. Params, the typed row of query.sql, and the legacy procedure arguments bound to its `?`s. */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

export type AttorneyStampParams = DateRangeParams;

/**
 * One row of query.sql. TODO(procedure): placeholder columns until the procedure body is exported;
 * DECIMAL columns will arrive as exact strings (sum them with toUnits, never Number()).
 */
export interface AttorneyStampRow {
	/** expected; confirm from the procedure */
	DocNo: string | null;
	/** placeholder: replace with the procedure's real result columns */
	Col1: string | null;
}

/** "2026-11-01" → "2026/11/01", the legacy VB6.Format(x, "yyyy/mm/dd") the procedure received. */
const legacyDate = (iso: string) => iso.replaceAll('-', '/');

/** The procedure's arguments in legacy order (FromDate, ToDate): one value per `?` of query.sql. */
export function bindParams({ from, to }: AttorneyStampParams): SqlValue[] {
	return [legacyDate(from), legacyDate(to)];
}

export function fetchRows(conn: Connection, params: AttorneyStampParams): Promise<AttorneyStampRow[]> {
	return runReportQuery<AttorneyStampRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<AttorneyStampParams, AttorneyStampRow> = { sql, bind: bindParams, fetch: fetchRows };
