/**
 * Nelson Transfer Tax: the data layer. Params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Legacy FromDate/ToDate: an inclusive "YYYY-MM-DD" receipt date range. */
export type NelsonxferParams = DateRangeParams;

/**
 * One row of query.sql (column aliases are the keys). Every column is nullable while query.sql is a placeholder.
 * TODO(procedure): columns guessed from the research notes (RcvReceiptItems transfer-tax columns). Replace with the
 * procedure's real result columns (and rename them in build.ts and pdf.ts).
 */
export interface NelsonxferRow {
	/** "YYYY-MM-DD" */
	ReceiptDay: string | null;
	ReceiptNumber: string | null;
	DocNo: string | null;
	Book: number | null;
	Page: number | null;
	/** DECIMAL as an exact string */
	Valuation: string | null;
	/** DECIMAL as an exact string */
	XferStamps: string | null;
	/** DECIMAL as an exact string */
	LandTransferFee: string | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams({ from, to }: NelsonxferParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: NelsonxferParams): Promise<NelsonxferRow[]> {
	return runReportQuery<NelsonxferRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<NelsonxferParams, NelsonxferRow> = { sql, bind: bindParams, fetch: fetchRows };
