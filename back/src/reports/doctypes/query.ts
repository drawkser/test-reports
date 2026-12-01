/** DRAFT. Params, the typed row of query.sql, and the legacy procedure arguments bound to its `?`s. */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** '1' = include decommissioned document types (legacy blnIncludeDecommissioned). */
export type DoctypesParams = { includeDecommissioned: '0' | '1' };

/**
 * One row of query.sql. TODO(procedure): placeholder columns until the procedure body is exported;
 * DECIMAL columns will arrive as exact strings (sum them with toUnits, never Number()).
 */
export interface DoctypesRow {
	/** placeholder: replace with the procedure's real result columns */
	Col1: string | null;
}

/** The procedure's arguments in legacy order (blnIncludeDecommissioned): one value per `?` of query.sql. */
export function bindParams({ includeDecommissioned }: DoctypesParams): SqlValue[] {
	return [includeDecommissioned];
}

export function fetchRows(conn: Connection, params: DoctypesParams): Promise<DoctypesRow[]> {
	return runReportQuery<DoctypesRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DoctypesParams, DoctypesRow> = { sql, bind: bindParams, fetch: fetchRows };
