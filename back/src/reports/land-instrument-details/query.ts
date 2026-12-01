import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** One land instrument with its first grantor and grantee (party columns NULL when it has none). */
export interface LandInstrumentRow {
	LandRecordId: number;
	DocNo: string | null;
	/** "YYYY-MM-DD" */
	RecordDay: string;
	Book: number | null;
	Page: number | null;
	Kind: string | null;
	Description: string | null;
	/** Free text in NXT (varchar), e.g. "1250.00". */
	Amount: string;
	GrantorName: string | null;
	GrantorGiven: string | null;
	GrantorCategory: string | null;
	GrantorStatus: string | null;
	GranteeName: string | null;
	GranteeGiven: string | null;
	GranteeCategory: string | null;
	GranteeStatus: string | null;
}

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to }: DateRangeParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: DateRangeParams): Promise<LandInstrumentRow[]> {
	return runReportQuery<LandInstrumentRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DateRangeParams, LandInstrumentRow> = { sql, bind: bindParams, fetch: fetchRows };
