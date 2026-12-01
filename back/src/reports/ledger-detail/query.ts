import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DepartmentLocationFilter, StationReceiverParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Same filters as the Ledger Summary screen ('' = all). */
export type LedgerDetailParams = StationReceiverParams & DepartmentLocationFilter;

/** A check or card payment of the receipt (JSON from query.sql; null entries are other payment types). */
export interface PaymentRef {
	/** DECIMAL as an exact string. */
	amount: string;
	/** Check number or card account. */
	number: string | null;
}

/** The fee columns of an item (legacy per-state item table columns). DECIMAL strings. */
export interface ItemFees {
	RecordingFee: string | null;
	SpecialFee: string | null;
	FloodplainMappingFee: string | null;
	XferStamps: string | null;
	LandTransferFee: string | null;
	DcrFee: string | null;
	PensionFund: string | null;
	AutomationFund: string | null;
	StateGeneralFund: string | null;
	StateTreasurerAmount: string | null;
	CountyReceipts: string | null;
	LineTotal: string | null;
}

/** One receipt item with its receipt's header and tender totals. */
export interface LedgerDetailRow extends ItemFees {
	ReceiptId: number;
	ReceiptNumber: string;
	/** "YYYY-MM-DD" */
	ReceiptDay: string;
	ReceiverName: string | null;
	Payer: string | null;
	Line1: string | null;
	Line2: string | null;
	ReceiptTotal: string | null;
	ChangeDue: string | null;
	CashAmount: string | null;
	CheckAmount: string | null;
	AchAmount: string | null;
	CardAmount: string | null;
	EscrowAmount: string | null;
	/** mysql2 parses JSON columns; NULL when the receipt has no payments. */
	Checks: (PaymentRef | null)[] | null;
	Cards: (PaymentRef | null)[] | null;
	/** Always NULL until gap:refunds is closed. */
	Refund: string | null;
	ReceiptItemId: number;
	IndexCategory: string | null;
	Code: string | null;
	Book: number | null;
	Page: number | null;
	DocNo: string | null;
	ItemTime: string | null;
	/** Always 0 until gap:item-void is closed. */
	IsVoid: number;
}

/** Values for the `?` placeholders of query.sql, in order. */
export function bindParams({ from, to, station, receiver, department, location }: LedgerDetailParams): SqlValue[] {
	return [from, to, station, station, receiver, receiver, department, department, location, location];
}

export function fetchRows(conn: Connection, params: LedgerDetailParams): Promise<LedgerDetailRow[]> {
	return runReportQuery<LedgerDetailRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<LedgerDetailParams, LedgerDetailRow> = { sql, bind: bindParams, fetch: fetchRows };
