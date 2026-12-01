import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { StationReceiverParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Date range plus the legacy screen filters. '' means "all". */
export type HuntFishParams = StationReceiverParams;

/** One license code or stamp code with its sales. */
export interface HuntFishRow {
	LineKind: 'License' | 'Stamp';
	Code: string;
	Name: string | null;
	/** DECIMAL as an exact string. */
	Fees: string | null;
	SaleCount: number;
}

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to, station, receiver }: HuntFishParams): SqlValue[] {
	return [from, to, station, station, receiver, receiver];
}

export function fetchRows(conn: Connection, params: HuntFishParams): Promise<HuntFishRow[]> {
	return runReportQuery<HuntFishRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<HuntFishParams, HuntFishRow> = { sql, bind: bindParams, fetch: fetchRows };
