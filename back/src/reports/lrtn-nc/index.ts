/**
 * TN Notice of Completion Report (legacy RPT_LRTN_NC, catalog id 64).
 * Franklin County (TN) list of notices of completion recorded in a period.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_LRTN_NC` (line ~1461) calls the procedure as
 * `Get_LRTNReport(FromDate, ToDate, inType)` and prints the result with the generic table engine
 * (CCSControls ExecuteReport; no .Designer.vb layout). The code names it "Get_LRTNReport", but that
 * variable is unused: the procedure actually run is the catalog SPName for report 64, so confirm the name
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
import { buildLrtnNcData } from './build';
import { renderLrtnNcCsv } from './csv';
import { renderLrtnNcPdf } from './pdf';
import { query } from './query';

export const lrtnNcReport = defineReport({
	meta: {
		id: 'lrtn-nc',
		title: 'TN Notice of Completion Report',
		category: 'County-specific',
		description: 'Lists recorded notices of completion for Franklin County in the selected period. (Franklin County, TN)',
		legacyName: 'TN Notice of Completion Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildLrtnNcData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Amount', value: data.totals.amount }] : [] }),
	filename: ({ from, to }) => `lrtn-nc_${from}_${to}`,
	renderPdf: renderLrtnNcPdf,
	renderCsv: renderLrtnNcCsv,
});
