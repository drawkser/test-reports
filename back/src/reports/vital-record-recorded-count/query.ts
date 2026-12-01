/** DRAFT. Params, the typed row of query.sql, and the legacy procedure arguments bound to its `?`s. */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

export type VitalRecordRecordedCountParams = DateRangeParams;

/**
 * One row of query.sql. TODO(procedure): placeholder columns until the procedure body is exported;
 * DECIMAL columns will arrive as exact strings (sum them with toUnits, never Number()).
 */
export interface VitalRecordRecordedCountRow {
	/** expected (Birth, Death, Marriage, Military); confirm from the procedure */
	VitalType: string | null;
	/** placeholder: replace with the procedure's real result columns */
	Col1: string | null;
}

/** "2026-11-01" → "2026/11/01", the legacy VB6.Format(x, "yyyy/mm/dd") the procedure received. */
const legacyDate = (iso: string) => iso.replaceAll('-', '/');

/** The procedure's arguments in legacy order (FromDate, ToDate): one value per `?` of query.sql. */
export function bindParams({ from, to }: VitalRecordRecordedCountParams): SqlValue[] {
	return [legacyDate(from), legacyDate(to)];
}

export function fetchRows(conn: Connection, params: VitalRecordRecordedCountParams): Promise<VitalRecordRecordedCountRow[]> {
	return runReportQuery<VitalRecordRecordedCountRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<VitalRecordRecordedCountParams, VitalRecordRecordedCountRow> = { sql, bind: bindParams, fetch: fetchRows };
