import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** The legacy printout had no parameters of its own (it printed the search screen's current rows). */
export type SearchResultsParams = Record<string, never>;

/** Placeholder row: search results vary by search type (land, vital, pro search...). */
export interface SearchResultRow {
	ResultText: string | null;
}

export function bindParams(_params: SearchResultsParams): SqlValue[] {
	return [];
}

export function fetchRows(conn: Connection, params: SearchResultsParams): Promise<SearchResultRow[]> {
	return runReportQuery<SearchResultRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<SearchResultsParams, SearchResultRow> = { sql, bind: bindParams, fetch: fetchRows };
