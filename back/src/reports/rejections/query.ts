/**
 * Rejection Report: the data layer. Params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Legacy FromDate/ToDate: an inclusive "YYYY-MM-DD" receipt date range. */
export type RejectionsParams = DateRangeParams;

/**
 * One row of query.sql (column aliases are the keys). Every column is nullable while query.sql is a placeholder.
 * TODO(procedure): columns unknown; guessed from the NXT rejection tables. Replace with the procedure's real result
 * columns (and rename them in build.ts and pdf.ts).
 */
export interface RejectionsRow {
	/** "YYYY-MM-DD" */
	RejectionDate: string | null;
	Source: string | null;
	Reference: string | null;
	Submitter: string | null;
	RejectedBy: string | null;
	Reasons: string | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams({ from, to }: RejectionsParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: RejectionsParams): Promise<RejectionsRow[]> {
	return runReportQuery<RejectionsRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<RejectionsParams, RejectionsRow> = { sql, bind: bindParams, fetch: fetchRows };
