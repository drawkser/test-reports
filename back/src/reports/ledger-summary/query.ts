import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DepartmentLocationFilter, StationReceiverParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Date range plus the legacy screen filters. '' means "all" for every filter. */
export type LedgerSummaryParams = StationReceiverParams & DepartmentLocationFilter;

/** The fee/fund sums of an 'item' row (legacy Fee1..Fee11 for NC/SC land records). DECIMAL strings. */
export const FEE_COLUMNS = [
	'RecordingFee', 'SpecialFee', 'FloodplainMappingFee', 'XferStamps', 'LandTransferFee', 'DcrFee',
	'PensionFund', 'AutomationFund', 'StateGeneralFund', 'StateTreasurerAmount', 'CountyReceipts', 'LineTotal',
] as const;
export type FeeColumn = (typeof FEE_COLUMNS)[number];

/**
 * One row of query.sql. RowKind 'item': a (day, doc type code) group with its sums (receipt columns NULL).
 * RowKind 'receipt': one receipt with its tender totals (item columns NULL; Code = receipt number, InstrType = payer).
 * Shared with ledger-summary-rollup (same SELECT list; ReceiptDay is NULL on its item rows).
 */
export type LedgerSummaryRow = Record<FeeColumn, string | null> & {
	RowKind: 'item' | 'receipt';
	/** "YYYY-MM-DD" */
	ReceiptDay: string | null;
	BookName: string | null;
	IndexCategory: string | null;
	Code: string | null;
	InstrType: string | null;
	ItemCount: number | null;
	ReceiptTotal: string | null;
	ChangeDue: string | null;
	CashAmount: string | null;
	CheckAmount: string | null;
	AchAmount: string | null;
	CardAmount: string | null;
	EscrowAmount: string | null;
};

/** Values for the `?` placeholders of query.sql, in order (the filter block once per UNION part). */
export function bindParams({ from, to, station, receiver, department, location }: LedgerSummaryParams): SqlValue[] {
	const filters = [from, to, station, station, receiver, receiver, department, department, location, location];
	return [...filters, ...filters];
}

export function fetchRows(conn: Connection, params: LedgerSummaryParams): Promise<LedgerSummaryRow[]> {
	return runReportQuery<LedgerSummaryRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<LedgerSummaryParams, LedgerSummaryRow> = { sql, bind: bindParams, fetch: fetchRows };
