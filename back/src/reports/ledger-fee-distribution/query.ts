/** DRAFT. The typed row of query.sql and the catalog procedure's arguments bound to its `?`s. */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** One printed line, as bound by ADRLedgerFeeDistribution (fldLabels / fldValues). */
export interface FeeDistributionRow {
	Labels: string | null;
	Values: string | null;
}

/** "2026-11-01" → "2026/11/01", the legacy VB6.Format(x, "yyyy/mm/dd") the procedure received. */
const legacyDate = (iso: string) => iso.replaceAll('-', '/');

/** FromDate, ToDate: one value per `?` of query.sql. */
export function bindParams({ from, to }: DateRangeParams): SqlValue[] {
	return [legacyDate(from), legacyDate(to)];
}

export function fetchRows(conn: Connection, params: DateRangeParams): Promise<FeeDistributionRow[]> {
	return runReportQuery<FeeDistributionRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DateRangeParams, FeeDistributionRow> = { sql, bind: bindParams, fetch: fetchRows };
