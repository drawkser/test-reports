/**
 * Continuous Receipt ID: the data layer. Params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Legacy FromDate/ToDate: an inclusive "YYYY-MM-DD" receipt date range. */
export type ContinuousreceiptidParams = DateRangeParams;

/**
 * One row of query.sql (column aliases are the keys). Every column is nullable while query.sql is a placeholder.
 * TODO(procedure): columns guessed from the research notes (RcvReceipts columns; Note = gap marker if the procedure
 * flags missing numbers). Replace with the procedure's real result columns (and rename them in build.ts and
 * pdf.ts).
 */
export interface ContinuousreceiptidRow {
	ReceiptNumber: string | null;
	/** "YYYY-MM-DD" */
	ReceiptDay: string | null;
	ReceiverName: string | null;
	/** DECIMAL as an exact string */
	Total: string | null;
	Note: string | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams({ from, to }: ContinuousreceiptidParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: ContinuousreceiptidParams): Promise<ContinuousreceiptidRow[]> {
	return runReportQuery<ContinuousreceiptidRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<ContinuousreceiptidParams, ContinuousreceiptidRow> = { sql, bind: bindParams, fetch: fetchRows };
