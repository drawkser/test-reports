/**
 * Copies Automation Fund: the data layer. Params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Legacy FromDate/ToDate: an inclusive "YYYY-MM-DD" receipt date range. */
export type AutomationCopiesParams = DateRangeParams;

/**
 * One row of query.sql (column aliases are the keys). Every column is nullable while query.sql is a placeholder.
 * TODO(procedure): columns guessed from the research notes (no-book RcvReceiptItems fee columns). Replace with the
 * procedure's real result columns (and rename them in build.ts and pdf.ts).
 */
export interface AutomationCopiesRow {
	/** "YYYY-MM-DD" */
	ReceiptDay: string | null;
	ReceiptNumber: string | null;
	ReceivingCode: string | null;
	/** totalled */
	PageCount: number | null;
	/** DECIMAL as an exact string */
	LineTotal: string | null;
	/** DECIMAL as an exact string */
	AutomationFund: string | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams({ from, to }: AutomationCopiesParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: AutomationCopiesParams): Promise<AutomationCopiesRow[]> {
	return runReportQuery<AutomationCopiesRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<AutomationCopiesParams, AutomationCopiesRow> = { sql, bind: bindParams, fetch: fetchRows };
