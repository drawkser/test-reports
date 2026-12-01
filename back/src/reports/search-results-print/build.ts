/**
 * Search Results Printout: placeholder logic. Legacy had no report class for it (see query.sql), so the
 * result rows are printed as plain lines.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import type { SearchResultRow } from './query';

export interface SearchResultsData {
	header: ReportHeader;
	lines: string[];
}

export function buildSearchResultsData(rows: SearchResultRow[], _params: unknown, ctx: BuildContext): SearchResultsData {
	return { header: reportHeader(ctx, ''), lines: rows.map((r) => r.ResultText ?? '') };
}
