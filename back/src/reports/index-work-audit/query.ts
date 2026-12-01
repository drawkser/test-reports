import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** One "document indexed" event with the users of each workflow step (NULL when the step hasn't happened). */
export interface IndexWorkRow {
	AuditId: number;
	/** "YYYY-MM-DD" */
	WorkDay: string;
	DocNo: string | null;
	Indexer: string | null;
	Rekeyer: string | null;
	Reviewer: string | null;
	/** Always NULL until the change audit is rebuilt (TODO(procedure) in query.sql). */
	ChangeAudit: string | null;
}

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to }: DateRangeParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: DateRangeParams): Promise<IndexWorkRow[]> {
	return runReportQuery<IndexWorkRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DateRangeParams, IndexWorkRow> = { sql, bind: bindParams, fetch: fetchRows };
