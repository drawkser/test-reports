import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/**
 * One row of query.sql: one item of a receipt that has an ACH payment, with the receipt's ACH total.
 * Also the row of ../ach-transfer-summary/query.sql (same columns, sorted by vendor first).
 */
export interface AchTransferItemRow {
	ReceiptId: number;
	/** "YYYY-MM-DD" */
	ReceiptDay: string;
	ReceiptNumber: string;
	/** NULL only if the payment's vendor row is missing. */
	VendorName: string | null;
	/** Receipt-level ACH total, DECIMAL as an exact string ("0.0000" possible). Repeated on every item row. */
	AchAmount: string;
	Payer: string | null;
	Line1: string | null;
	/** NULL when the receipt has no items (then the item columns are NULL too). */
	ItemId: number | null;
	InstrType: string | null;
	Book: number | null;
	Page: number | null;
	/** "YYYY-MM-DD HH:MM:SS" */
	ItemCreatedAt: string | null;
}

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to }: DateRangeParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: DateRangeParams): Promise<AchTransferItemRow[]> {
	return runReportQuery<AchTransferItemRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DateRangeParams, AchTransferItemRow> = { sql, bind: bindParams, fetch: fetchRows };
