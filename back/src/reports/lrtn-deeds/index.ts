/**
 * TN Deeds Report (legacy RPT_LRTN_DEEDS, catalog id 61).
 * Franklin County (TN) list of deeds recorded in a period.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_LRTN_DEEDS` (line ~1326) calls the procedure as
 * `Get_LRTNReport(FromDate, ToDate, inType)` and prints the result with the generic table engine
 * (CCSControls ExecuteReport; no .Designer.vb layout). The code names it "Get_LRTNReport", but that
 * variable is unused: the procedure actually run is the catalog SPName for report 61, so confirm the name
 * with `CALL GetCCSReports()` before exporting it.
 *
 * Get_LRTNReport serves the four TN reports (lrtn-deeds, lrtn-td, lrtn-liens, lrtn-nc); only inType
 * differs. Each folder stays self-contained: keep their query.sql files in sync when porting.
 *
 * Gaps (data/gaps.json): legacy-procedures.
 * County: Franklin County, TN only. Not used by Gaston, NC (the deployed county): port only if a TN county
 * migrates.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildLrtnDeedsData } from './build';
import { renderLrtnDeedsCsv } from './csv';
import { renderLrtnDeedsPdf } from './pdf';
import { query } from './query';

export const lrtnDeedsReport = defineReport({
	meta: {
		id: 'lrtn-deeds',
		title: 'TN Deeds Report',
		category: 'County-specific',
		description: 'Lists recorded deeds for Franklin County in the selected period. (Franklin County, TN)',
		legacyName: 'TN Deeds Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildLrtnDeedsData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Amount', value: data.totals.amount }] : [] }),
	filename: ({ from, to }) => `lrtn-deeds_${from}_${to}`,
	renderPdf: renderLrtnDeedsPdf,
	renderCsv: renderLrtnDeedsCsv,
});
