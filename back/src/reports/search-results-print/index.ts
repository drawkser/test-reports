/**
 * Search Results Printout (legacy RPT_SEARCH_RESULTS_PRINT): NOT A REPORT. It printed whatever rows a search
 * screen showed, and no legacy menu reaches it (only commented-out code and frmVitalSearch reference it).
 * Legacy files: ctlLedgerReports.vb, frmVitalSearch.vb, cReports.vb. Gap: not-a-report.
 *
 * RECOMMENDATION: drop it from the catalog; if users want to print search results, add print/export to the NXT
 * search screens instead. This draft only exists so the decision is visible; see "Build guide" in the app.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { buildSearchResultsData } from './build';
import { renderSearchResultsCsv } from './csv';
import { renderSearchResultsPdf } from './pdf';
import { query, type SearchResultsParams } from './query';

export const searchResultsPrintReport = defineReport({
	meta: {
		id: 'search-results-print',
		title: 'Search Results Printout',
		category: 'Utilities',
		description: 'Prints rows from an existing search result set.',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: [],
	parseParams: (): SearchResultsParams => ({}),
	query,
	build: buildSearchResultsData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }),
	filename: () => 'search-results-print',
	renderPdf: renderSearchResultsPdf,
	renderCsv: renderSearchResultsCsv,
});
