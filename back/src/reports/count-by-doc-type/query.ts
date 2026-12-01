/**
 * Count by Doc Type: the data layer. Params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Legacy FromDate/ToDate: an inclusive "YYYY-MM-DD" receipt date range. */
export type CountByDocTypeParams = DateRangeParams;

/**
 * One row of query.sql (column aliases are the keys). Every column is nullable while query.sql is a placeholder.
 * TODO(procedure): columns guessed from the report name (one row per document type with a count). Replace with the
 * procedure's real result columns (and rename them in build.ts and pdf.ts).
 */
export interface CountByDocTypeRow {
	DocType: string | null;
	InstrType: string | null;
	/** totalled */
	DocCount: number | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams({ from, to }: CountByDocTypeParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: CountByDocTypeParams): Promise<CountByDocTypeRow[]> {
	return runReportQuery<CountByDocTypeRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<CountByDocTypeParams, CountByDocTypeRow> = { sql, bind: bindParams, fetch: fetchRows };
