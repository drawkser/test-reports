/** DRAFT. Params, the typed row of query.sql, and the legacy procedure arguments bound to its `?`s. */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

export type ErecordingActivityTotalsParams = DateRangeParams;

/**
 * One row of query.sql. TODO(procedure): placeholder columns until the procedure body is exported;
 * DECIMAL columns will arrive as exact strings (sum them with toUnits, never Number()).
 */
export interface ErecordingActivityTotalsRow {
	/** placeholder: replace with the procedure's real result columns */
	Col1: string | null;
}

/** The procedure's arguments in legacy order (FromDate, ToDate): one value per `?` of query.sql. */
export function bindParams({ from, to }: ErecordingActivityTotalsParams): SqlValue[] {
	return [`${from} 00:00:00`, `${to} 00:00:00`];
}

export function fetchRows(conn: Connection, params: ErecordingActivityTotalsParams): Promise<ErecordingActivityTotalsRow[]> {
	return runReportQuery<ErecordingActivityTotalsRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<ErecordingActivityTotalsParams, ErecordingActivityTotalsRow> = { sql, bind: bindParams, fetch: fetchRows };
