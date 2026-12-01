/**
 * Additional Index Amount: the data layer. Params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Legacy FromDate/ToDate: an inclusive "YYYY-MM-DD" receipt date range. */
export type IndexAmountParams = DateRangeParams;

/**
 * One row of query.sql (column aliases are the keys). Every column is nullable while query.sql is a placeholder.
 * TODO(procedure): columns guessed from the research notes (LandRecordAdditionalIndexData + LandRecords). Replace with
 * the procedure's real result columns (and rename them in build.ts and pdf.ts).
 */
export interface IndexAmountRow {
	/** "YYYY-MM-DD" */
	RecordDate: string | null;
	DocNo: string | null;
	Kind: string | null;
	Book: number | null;
	Page: number | null;
	/** DECIMAL as an exact string */
	Amount: string | null;
	/** DECIMAL as an exact string */
	Consideration: string | null;
	/** DECIMAL as an exact string */
	RecordedAmount: string | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams({ from, to }: IndexAmountParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: IndexAmountParams): Promise<IndexAmountRow[]> {
	return runReportQuery<IndexAmountRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<IndexAmountParams, IndexAmountRow> = { sql, bind: bindParams, fetch: fetchRows };
