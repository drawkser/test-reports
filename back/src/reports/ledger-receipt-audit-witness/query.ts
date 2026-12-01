/**
 * Receipt Audit Report - Witness: the data layer. Params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Legacy FromDate/ToDate: an inclusive "YYYY-MM-DD" receipt date range. */
export type LedgerReceiptAuditWitnessParams = DateRangeParams;

/**
 * One row of query.sql (column aliases are the keys). Every column is nullable while query.sql is a placeholder.
 * TODO(procedure): columns guessed from the legacy RcvAudit columns (CDALReceipt.vb); only ReceiptNumber is confirmed
 * by the VB post-processing call. Replace with the procedure's real result columns (and rename them in
 * build.ts and pdf.ts).
 */
export interface LedgerReceiptAuditWitnessRow {
	ChangeDate: string | null;
	ReceiptNumber: string | null;
	ReceiptItemId: number | null;
	Station: string | null;
	UserName: string | null;
	Witness: string | null;
	TableChanged: string | null;
	FieldChanged: string | null;
	OriginalValue: string | null;
	NewValue: string | null;
	Reason: string | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams({ from, to }: LedgerReceiptAuditWitnessParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: LedgerReceiptAuditWitnessParams): Promise<LedgerReceiptAuditWitnessRow[]> {
	return runReportQuery<LedgerReceiptAuditWitnessRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<LedgerReceiptAuditWitnessParams, LedgerReceiptAuditWitnessRow> = { sql, bind: bindParams, fetch: fetchRows };
