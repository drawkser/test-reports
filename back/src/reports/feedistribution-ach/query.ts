/**
 * Fee Distribution ACH Payments: the data layer. Params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/**
 * Legacy optRangeType + one from/to pair: "YYYY-MM-DD" dates when rangeType is "date", transaction ids when "id"
 * (the legacy screen sends either in the same FromDate/ToDate arguments).
 */
export type FeedistributionAchParams = { rangeType: 'date' | 'id'; from: string; to: string };

/**
 * One row of query.sql (column aliases are the keys). Every column is nullable while query.sql is a placeholder.
 * TODO(procedure): columns unknown; guessed as one row per fee bucket (like the Fee Distribution Summary). Replace
 * with the procedure's real result columns (and rename them in build.ts and pdf.ts).
 */
export interface FeedistributionAchRow {
	Fee: string | null;
	/** DECIMAL as an exact string */
	Amount: string | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams({ from, to }: FeedistributionAchParams): SqlValue[] {
	// TODO(procedure): read how the procedure tells a date range from an id range; the NXT query should bind rangeType explicitly.
	return [from, to];
}

export function fetchRows(conn: Connection, params: FeedistributionAchParams): Promise<FeedistributionAchRow[]> {
	return runReportQuery<FeedistributionAchRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<FeedistributionAchParams, FeedistributionAchRow> = { sql, bind: bindParams, fetch: fetchRows };
