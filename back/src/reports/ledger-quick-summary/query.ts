/** DRAFT. Params, the typed row of query.sql, and how params bind to its `?`s. Shared with ledger-quick-summary-rollup. */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/**
 * TODO(params): legacy also filters by "This Station" (receipt number suffix = station id), Receiver
 * (d.ReceiverName) and a receipt-item ID range instead of dates. Only the date range is ported.
 */
export type QuickSummaryParams = DateRangeParams;

/** One row of query.sql (also the rollup query). DECIMALs are exact strings. */
export interface QuickSummaryRow {
	/** "LR", "NB" or "ESCROWCREDIT" (DocTypes.IndexCategory). */
	IndexCategory: string;
	Book: string;
	/** "YYYY-MM-DD"; NULL in the rollup query. */
	RDay: string | null;
	Code: string;
	Name: string | null;
	ItemCount: number;
	LineTotal: string | null;
	Fee1: string | null;
	/** Fee2..Fee4 are NULL outside land records (LR). */
	Fee2: string | null;
	Fee3: string | null;
	Fee4: string | null;
}

export function bindParams({ from, to }: QuickSummaryParams): SqlValue[] {
	return [from, to];
}

/** query.ts of a quick summary variant (daily or rollup): same params and row, its own SQL. */
export function quickSummaryQuery(text: string): ReportQuery<QuickSummaryParams, QuickSummaryRow> {
	return {
		sql: text,
		bind: bindParams,
		fetch: (conn: Connection, params) => runReportQuery<QuickSummaryRow>(conn, text, bindParams(params)),
	};
}

export const query = quickSummaryQuery(sql);
