/**
 * Bulk Print Image List: the data layer. Params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Legacy FromDate/ToDate: an inclusive "YYYY-MM-DD" receipt date range. */
export type BulkPrintImagesParams = DateRangeParams;

/**
 * One row of query.sql (column aliases are the keys). Every column is nullable while query.sql is a placeholder.
 * TODO(procedure): columns guessed from gap bulk-print-log (book/page, kind, doc no, page count). Replace with the
 * procedure's real result columns (and rename them in build.ts and pdf.ts).
 */
export interface BulkPrintImagesRow {
	/** "YYYY-MM-DD" */
	RecordDate: string | null;
	BookType: string | null;
	Book: number | null;
	Page: number | null;
	Kind: string | null;
	DocNo: string | null;
	/** totalled */
	PageCount: number | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams({ from, to }: BulkPrintImagesParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: BulkPrintImagesParams): Promise<BulkPrintImagesRow[]> {
	return runReportQuery<BulkPrintImagesRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<BulkPrintImagesParams, BulkPrintImagesRow> = { sql, bind: bindParams, fetch: fetchRows };
