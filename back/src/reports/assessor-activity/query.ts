/**
 * Assessor Activity: the data layer. Params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Legacy FromDate/ToDate: an inclusive "YYYY-MM-DD" receipt date range. */
export type AssessorActivityParams = DateRangeParams;

/**
 * One row of query.sql (column aliases are the keys). Every column is nullable while query.sql is a placeholder.
 * TODO(procedure): columns guessed from the research notes (LandRecords + additional index parcel/map + transfer tax).
 * Replace with the procedure's real result columns (and rename them in build.ts and pdf.ts).
 */
export interface AssessorActivityRow {
	/** "YYYY-MM-DD" */
	RecordDate: string | null;
	DocNo: string | null;
	Book: number | null;
	Page: number | null;
	Kind: string | null;
	Grantor: string | null;
	Grantee: string | null;
	Parcel: string | null;
	Map: string | null;
	District: string | null;
	/** DECIMAL as an exact string */
	Consideration: string | null;
	/** DECIMAL as an exact string */
	XferStamps: string | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams({ from, to }: AssessorActivityParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: AssessorActivityParams): Promise<AssessorActivityRow[]> {
	return runReportQuery<AssessorActivityRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<AssessorActivityParams, AssessorActivityRow> = { sql, bind: bindParams, fetch: fetchRows };
