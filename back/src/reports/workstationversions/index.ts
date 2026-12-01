/**
 * Workstation Versions (legacy RPT_WORKSTATIONVERSIONS, catalog id 68).
 * Lists each workstation and the CCS software version it runs; an IT support utility, not a business
 * report (JIRA 3078).
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_WORKSTATIONVERSIONS` (line ~1851) calls the procedure as
 * `Get_WorkstationVersionReport()` and prints the result with the generic table engine (CCSControls
 * ExecuteReport; no .Designer.vb layout). The code names it "Get_WorkstationVersionReport", but that
 * variable is unused: the procedure actually run is the catalog SPName for report 68, so confirm the name
 * with `CALL GetCCSReports()` before exporting it.
 *
 * Gaps (data/gaps.json): legacy-procedures, not-a-report.
 * County: Deployed county is Gaston, NC. Decide first (gap not-a-report) whether NXT needs this at all.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import type { ParamDef } from '../types';
import { buildWorkstationversionsData } from './build';
import { renderWorkstationversionsCsv } from './csv';
import { renderWorkstationversionsPdf } from './pdf';
import { query, type WorkstationversionsParams } from './query';

/** The legacy screen shows the date inputs but sends nothing: the procedure takes no parameters. */
const PARAMS: ParamDef[] = [];

export const workstationversionsReport = defineReport({
	meta: {
		id: 'workstationversions',
		title: 'Workstation Versions',
		category: 'Utilities',
		description: 'Lists installed software versions by workstation.',
		legacyName: 'Workstation Versions',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: PARAMS,
	parseParams: (): WorkstationversionsParams => ({}),
	query,
	build: buildWorkstationversionsData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }),
	filename: () => 'workstationversions',
	renderPdf: renderWorkstationversionsPdf,
	renderCsv: renderWorkstationversionsCsv,
});
