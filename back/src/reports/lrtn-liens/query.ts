/**
 * TN Liens Report: the data layer. Params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Legacy FromDate/ToDate: an inclusive "YYYY-MM-DD" date range (inType is fixed, see IN_TYPE). */
export type LrtnLiensParams = DateRangeParams;

/** inType the legacy screen passes to Get_LRTNReport for this report (not a user input). */
export const IN_TYPE = 'LIENS';

/**
 * One row of query.sql (column aliases are the keys). Every column is nullable while query.sql is a placeholder.
 * TODO(procedure): columns guessed from the research notes (LandRecords columns); the procedure decides the real
 * projection. Replace with the procedure's real result columns (and rename them in build.ts and pdf.ts).
 */
export interface LrtnLiensRow {
	/** "YYYY-MM-DD" */
	RecordDate: string | null;
	DocNo: string | null;
	Book: number | null;
	Page: number | null;
	Kind: string | null;
	Grantor: string | null;
	Grantee: string | null;
	/** DECIMAL as an exact string */
	Amount: string | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams({ from, to }: LrtnLiensParams): SqlValue[] {
	return [from, to, IN_TYPE];
}

export function fetchRows(conn: Connection, params: LrtnLiensParams): Promise<LrtnLiensRow[]> {
	return runReportQuery<LrtnLiensRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<LrtnLiensParams, LrtnLiensRow> = { sql, bind: bindParams, fetch: fetchRows };
