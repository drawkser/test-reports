import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { StationReceiverParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Date range plus the legacy screen filters. '' means "all". */
export type TransferParams = StationReceiverParams;

/** One (document, party) row. The additional index columns are free text in NXT. */
export interface TransferPartyRow {
	LandRecordId: number;
	/** "YYYY-MM-DD" */
	RecordDay: string;
	Book: number | null;
	Page: number | null;
	District: string | null;
	Map: string | null;
	Parcel: string | null;
	CharacterOfInterestConveyed: string | null;
	OriginalQuantity: string | null;
	PartConveyed: string | null;
	ExceptionsAndReservations: string | null;
	OriginalRemarks: string | null;
	PartyType: 'OR' | 'EE' | null;
	PartyName: string | null;
	PartyGiven: string | null;
	PartyStatus: string | null;
}

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to, station, receiver }: TransferParams): SqlValue[] {
	return [from, to, station, station, receiver, receiver];
}

export function fetchRows(conn: Connection, params: TransferParams): Promise<TransferPartyRow[]> {
	return runReportQuery<TransferPartyRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<TransferParams, TransferPartyRow> = { sql, bind: bindParams, fetch: fetchRows };
