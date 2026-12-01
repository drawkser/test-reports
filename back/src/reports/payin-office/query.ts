/**
 * Pay In Office: the data layer. Params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Legacy FromDate/ToDate: an inclusive "YYYY-MM-DD" date range (inType is fixed, see IN_TYPE). */
export type PayinOfficeParams = DateRangeParams;

/** inType the legacy screen passes to Get_OHPayInReport for this report (not a user input). */
export const IN_TYPE = 'OFFICE';

/**
 * One row of query.sql (column aliases are the keys). Every column is nullable while query.sql is a placeholder.
 * TODO(procedure): columns unknown; nothing in the VB source names them; these are placeholders for a receipt/payment
 * listing. Replace with the procedure's real result columns (and rename them in build.ts and pdf.ts).
 */
export interface PayinOfficeRow {
	/** "YYYY-MM-DD" */
	ReceiptDay: string | null;
	ReceiptNumber: string | null;
	ReceivedFrom: string | null;
	PaymentType: string | null;
	/** DECIMAL as an exact string */
	Amount: string | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams({ from, to }: PayinOfficeParams): SqlValue[] {
	return [from, to, IN_TYPE];
}

export function fetchRows(conn: Connection, params: PayinOfficeParams): Promise<PayinOfficeRow[]> {
	return runReportQuery<PayinOfficeRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<PayinOfficeParams, PayinOfficeRow> = { sql, bind: bindParams, fetch: fetchRows };
