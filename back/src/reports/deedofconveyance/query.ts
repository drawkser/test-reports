import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { StationReceiverParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Date range plus the legacy screen filters. '' means "all". */
export type DeedOfConveyanceParams = StationReceiverParams;

/** One (deed, party) row; party columns are NULL when the deed has no active party. */
export interface DeedPartyRow {
	LandRecordId: number;
	DocNo: string | null;
	/** "YYYY-MM-DD" */
	RecordDay: string;
	Kind: string | null;
	Book: number | null;
	Page: number | null;
	Description: string | null;
	Valuation: number | null;
	PartyId: number | null;
	PartyType: 'OR' | 'EE' | null;
	PartyCategory: string | null;
	PartyName: string | null;
	PartyGiven: string | null;
	PartyStatus: string | null;
}

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to, station, receiver }: DeedOfConveyanceParams): SqlValue[] {
	return [from, to, station, station, receiver, receiver];
}

export function fetchRows(conn: Connection, params: DeedOfConveyanceParams): Promise<DeedPartyRow[]> {
	return runReportQuery<DeedPartyRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DeedOfConveyanceParams, DeedPartyRow> = { sql, bind: bindParams, fetch: fetchRows };
