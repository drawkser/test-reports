/**
 * TEMPLATE. The data layer: the params type, one typed row of query.sql, and how params bind to its `?`s.
 * Nothing here formats or computes; that belongs in build.ts.
 */
import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/**
 * Validated request params. Most legacy ledger reports take a receipt date range.
 * TODO(params): if the legacy report has more filters (station, department, receipt range, ...),
 * use a `type` (not an `interface`) like `DateRangeParams & { department: string }` and write a
 * matching parseParams + ParamDef[] in index.ts.
 */
export type TemplateParams = DateRangeParams;

/**
 * One row exactly as query.sql returns it (column aliases are the keys).
 * DECIMAL columns arrive as exact strings ("123.4500"): never convert them with Number() for sums.
 */
export interface TemplateRow {
	ReceiptId: number;
	ReceiptNumber: string;
	/** "YYYY-MM-DD" */
	ReceiptDay: string;
	Total: string | null;
}

/** Values for the `?` placeholders of query.sql, in the order they appear there. */
export function bindParams({ from, to }: TemplateParams): SqlValue[] {
	return [from, to];
}

export function fetchRows(conn: Connection, params: TemplateParams): Promise<TemplateRow[]> {
	return runReportQuery<TemplateRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<TemplateParams, TemplateRow> = { sql, bind: bindParams, fetch: fetchRows };
