import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { StationReceiverParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Date range plus the legacy screen filters. '' means "all". */
export type GranteeParams = StationReceiverParams;

/** One recorded land-record item. Shared with grantee-pike-booktype-filter (same SELECT list). */
export interface GranteeItemRow {
	ReceiptItemId: number;
	/** "YYYY-MM-DD" */
	RecordedDay: string;
	BookName: string;
	InstrType: string | null;
	Kind: string | null;
	Book: number | null;
	Page: number | null;
	PageCount: number | null;
	/** DECIMAL as an exact string. */
	Tax: string | null;
	/** KY fee columns: NULL until gap:state-fees is closed. */
	ClerkFee: string | null;
	Postage: string | null;
	StateFee: string | null;
	HousingFund: string | null;
	ArchiveFee: string | null;
	/** 1 when the receipt has a cash or check payment. */
	PaidCashOrCheck: number;
	GranteeName: string | null;
	GranteeGiven: string | null;
	GranteeCategory: string | null;
	GrantorName: string | null;
}

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to, station, receiver }: GranteeParams): SqlValue[] {
	return [from, to, station, station, receiver, receiver];
}

export function fetchRows(conn: Connection, params: GranteeParams): Promise<GranteeItemRow[]> {
	return runReportQuery<GranteeItemRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<GranteeParams, GranteeItemRow> = { sql, bind: bindParams, fetch: fetchRows };
