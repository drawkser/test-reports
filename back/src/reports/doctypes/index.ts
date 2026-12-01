/**
 * Document Types Listing (legacy RPT_DOCTYPES, catalog id 34): Printable list of document types (code, instrument type, book, category) from Book Manager, optionally including decommissioned ones.
 *
 * Legacy data: catalog procedure for report id 34 (run `CALL GetCCSReports();` to get its SPName).
 * Legacy screen: frmBookManager.vb (Book Manager > Print), not ctlLedgerReports.vb.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): report-catalog, legacy-procedures.
 * Printed from Book Manager > Print, not from the Ledger Reports screen.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import type { ParamDef } from '../types';
import { buildDoctypesData } from './build';
import { renderDoctypesCsv } from './csv';
import { renderDoctypesPdf } from './pdf';
import { query, type DoctypesParams } from './query';

/** Book Manager's "Exclude decommissioned" checkbox, inverted (the procedure takes "include"). */
const PARAMS: ParamDef[] = [
	{
		name: 'includeDecommissioned', label: 'Include decommissioned', type: 'select', required: true,
		options: [{ value: '0', label: 'No' }, { value: '1', label: 'Yes' }],
	},
];

function parseParams(body: unknown): DoctypesParams | string {
	const { includeDecommissioned = '0' } = (body ?? {}) as Record<string, unknown>;
	if (includeDecommissioned !== '0' && includeDecommissioned !== '1') return '`includeDecommissioned` must be "0" or "1"';
	return { includeDecommissioned: includeDecommissioned === '1' ? '1' : '0' };
}

export const doctypesReport = defineReport({
	meta: {
		id: 'doctypes',
		title: 'Document Types Listing',
		category: 'Utilities',
		description: 'Printable list of configured document types, optionally including decommissioned ones.',
		legacyName: 'Document Types Listing',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: PARAMS,
	parseParams,
	query,
	build: buildDoctypesData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ includeDecommissioned }) => `doctypes${includeDecommissioned === '1' ? '_all' : ''}`,
	renderPdf: renderDoctypesPdf,
	renderCsv: renderDoctypesCsv,
});
