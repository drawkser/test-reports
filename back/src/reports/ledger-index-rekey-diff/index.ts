/**
 * Index Rekey Differences Report (legacy RPT_LEDGER_INDEX_REKEY_DIFF, catalog id 28): Lists documents where the second (rekey) indexing pass differs from the first indexing pass, so a supervisor can see quality issues.
 *
 * Legacy data: catalog procedure for report id 28 (run `CALL GetCCSReports();` to get its SPName).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_LEDGER_INDEX_REKEY_DIFF`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): report-catalog, legacy-procedures, indexing-history.
 * Legacy data: IndexRekey, IndexUnverified and rekeyaudit / IndexRekeyRecon. The similar Rekey screen report (ADRRekeyDiffs) prints DocNo, Code, Kind, Book, Page, Date, Grantor/Grantee with givens, RefKind/RefBook/RefPage; expect similar columns.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildLedgerIndexRekeyDiffData } from './build';
import { renderLedgerIndexRekeyDiffCsv } from './csv';
import { renderLedgerIndexRekeyDiffPdf } from './pdf';
import { query } from './query';

export const ledgerIndexRekeyDiffReport = defineReport({
	meta: {
		id: 'ledger-index-rekey-diff',
		title: 'Index Rekey Differences Report',
		category: 'Indexing',
		description: 'Lists differences between first-key and rekey (verification) index entries for documents in a date range.',
		legacyName: 'Index Rekey Differences Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildLedgerIndexRekeyDiffData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `ledger-index-rekey-diff_${from}_${to}`,
	renderPdf: renderLedgerIndexRekeyDiffPdf,
	renderCsv: renderLedgerIndexRekeyDiffCsv,
});
