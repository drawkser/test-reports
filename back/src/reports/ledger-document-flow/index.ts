/**
 * Document Flow Report (legacy RPT_LEDGER_DOCUMENT_FLOW, catalog id 29): Matrix showing how many documents reached each workflow stage (received, indexed, rekeyed, reviewed, returned...) per period, used to monitor backlog.
 *
 * Legacy data: catalog procedure for report id 29 (run `CALL GetCCSReports();` to get its SPName).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_LEDGER_DOCUMENT_FLOW`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): report-catalog, legacy-procedures, doc-return-info.
 * The procedure returns SEVERAL result sets; CCSControls ReportDataManipulation.DataFlowReport(ds, catalog labels) pivots them into a grid Col1..ColN (closed-source DLL: decompile it with ILSpy to port the pivot).
 * Grid layout: Col1 is the row label (1.25", right-aligned), every other column 0.65" centered; a blank catalog label means a 0.1" spacer column.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildLedgerDocumentFlowData } from './build';
import { renderLedgerDocumentFlowCsv } from './csv';
import { renderLedgerDocumentFlowPdf } from './pdf';
import { query } from './query';

export const ledgerDocumentFlowReport = defineReport({
	meta: {
		id: 'ledger-document-flow',
		title: 'Document Flow Report',
		category: 'Land Records',
		description: 'Matrix of document counts by received/return method and workflow stage for a date range (requires Document Return Tracking).',
		legacyName: 'Document Flow Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildLedgerDocumentFlowData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `ledger-document-flow_${from}_${to}`,
	renderPdf: renderLedgerDocumentFlowPdf,
	renderCsv: renderLedgerDocumentFlowCsv,
});
