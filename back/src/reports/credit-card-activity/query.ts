/** DRAFT. Params, the typed row of query.sql, and the Get_CreditCardReport arguments bound to its `?`s. */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** From / To plus the legacy station and receiver filters ('0' / '' = all). */
export type CreditCardParams = DateRangeParams & { station: string; receiver: string };

/** One row as Get_CreditCardReport returns it (column names with spaces are the procedure's). */
export interface CreditCardRow {
	ReceiptNumber: string | null;
	Origin: string | null;
	/** "YYYY-MM-DD" */
	ProcessDate: string | null;
	/** "YYYY-MM-DD HH:MM:SS" */
	'Transaction Date': string | null;
	'Bank Transfer Reference': string | null;
	/** DECIMAL as an exact string. */
	Amount: string | null;
}

/** "2026-11-01" → "2026/11/01", the legacy VB6.Format(x, "yyyy/mm/dd") the procedure received. */
const legacyDate = (iso: string) => iso.replaceAll('-', '/');

/** FromDate, ToDate, InStationID, InReceiverName: one value per `?` of query.sql. */
export function bindParams({ from, to, station, receiver }: CreditCardParams): SqlValue[] {
	return [legacyDate(from), legacyDate(to), station, receiver];
}

export function fetchRows(conn: Connection, params: CreditCardParams): Promise<CreditCardRow[]> {
	return runReportQuery<CreditCardRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<CreditCardParams, CreditCardRow> = { sql, bind: bindParams, fetch: fetchRows };
