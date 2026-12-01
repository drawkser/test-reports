/** DRAFT. Params, the typed row of query.sql, and how params bind to its `?`s. */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** One receipt day (legacy uses only the From field for this report). */
export type CashDrawerParams = { date: string };

/** One receipt. DECIMAL columns are exact strings. */
export interface CashDrawerRow {
	ReceiptId: number;
	ReceiptNumber: string;
	/** Receipt-number suffix after '-', '0' for web-portal receipts. */
	Station: string;
	ReceiverName: string | null;
	/** "HH:MM:SS" */
	EntryTime: string;
	CustomerName: string | null;
	ReceiptTotal: string | null;
	ChangeDue: string | null;
	CheckCount: number;
	CheckAmount: string;
	CashTendered: string;
	AchAmount: string;
	/** Card payments (legacy "pay account"). */
	PayAccountAmount: string;
	EscrowAmount: string;
}

export function bindParams({ date }: CashDrawerParams): SqlValue[] {
	return [date, date];
}

export function fetchRows(conn: Connection, params: CashDrawerParams): Promise<CashDrawerRow[]> {
	return runReportQuery<CashDrawerRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<CashDrawerParams, CashDrawerRow> = { sql, bind: bindParams, fetch: fetchRows };
