/**
 * Bulk Print Image List (legacy RPT_BULK_PRINT_IMAGES, catalog id 46).
 * Lists the recorded documents (with images) that Bulk Print covers for a date range, so staff can check
 * the printed output (JIRA 2447).
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_BULK_PRINT_IMAGES` (line ~823) calls the procedure as
 * `GetBulkPrintImageList(FromDate, ToDate)` and prints the result with the generic table engine
 * (CCSControls ExecuteReport; no .Designer.vb layout). The code names it "GetBulkPrintImageList", but that
 * variable is unused: the procedure actually run is the catalog SPName for report 46, so confirm the name
 * with `CALL GetCCSReports()` before exporting it.
 *
 * Gaps (data/gaps.json): legacy-procedures, bulk-print-log.
 * County: Deployed county is Gaston, NC: check legacy LedgerReportsEnabled.BulkPrintImagesList in Gaston's
 * DB first; if it is 0, Gaston never used this report.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildBulkPrintImagesData } from './build';
import { renderBulkPrintImagesCsv } from './csv';
import { renderBulkPrintImagesPdf } from './pdf';
import { query } from './query';

export const bulkPrintImagesReport = defineReport({
	meta: {
		id: 'bulk-print-images',
		title: 'Bulk Print Image List',
		category: 'Land Records',
		description: 'Lists documents queued/processed for bulk image printing in a date range.',
		legacyName: 'Bulk Print Image List',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildBulkPrintImagesData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Pages', value: data.totals.pageCount }] : [] }),
	filename: ({ from, to }) => `bulk-print-images_${from}_${to}`,
	renderPdf: renderBulkPrintImagesPdf,
	renderCsv: renderBulkPrintImagesCsv,
});
