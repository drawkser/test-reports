/**
 * Workstation Versions: the data layer. Params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** No parameters (legacy GetDataSetFromStoredProcNoParams). */
export type WorkstationversionsParams = Record<string, never>;

/**
 * One row of query.sql (column aliases are the keys). Every column is nullable while query.sql is a placeholder.
 * TODO(procedure): columns guessed from the NXT Workstations table (SystemDevice). Replace with the procedure's real
 * result columns (and rename them in build.ts and pdf.ts).
 */
export interface WorkstationversionsRow {
	MachineName: string | null;
	StationDescription: string | null;
	VersionNumber: string | null;
	LoginTime: string | null;
	LogoutTime: string | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams(_params: WorkstationversionsParams): SqlValue[] {
	return [];
}

export function fetchRows(conn: Connection, params: WorkstationversionsParams): Promise<WorkstationversionsRow[]> {
	return runReportQuery<WorkstationversionsRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<WorkstationversionsParams, WorkstationversionsRow> = { sql, bind: bindParams, fetch: fetchRows };
