/**
 * Ledger - Land Instrument Details (legacy RPT_LAND_INSTRUMENT_DETAILs): land instruments dated in a range that
 * have an Amount in their additional index data, with the first grantor / grantee (and status), book/page,
 * kind, description and amount, plus a total. Legacy: CLedgerLandInstrumentDetailsReport.vb
 * (class CLedgerLandInstrDetailsRpt) + ADRLandInstrumentDetailReport.
 * Gaps (data/gaps.json): party-annotations (party status may be blank for migrated records).
 * The legacy screen also sets station / receiver, but the query never used them, so they are not ported.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildLandInstrumentData } from './build';
import { renderLandInstrumentCsv } from './csv';
import { renderLandInstrumentPdf } from './pdf';
import { query } from './query';

export const landInstrumentDetailsReport = defineReport({
	meta: {
		id: 'land-instrument-details',
		title: 'Ledger - Land Instrument Details',
		category: 'Land Records',
		description: 'Lists dated land instruments with the first named parties, book and page, description, and amount.',
		legacyName: 'Ledger - Land Instrument Details',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS, // legacy From / To instrument date
	parseParams: parseDateRange,
	query,
	build: buildLandInstrumentData,
	summary: (data) => ({ rows: data.lines.length, totals: [{ label: 'Total Amount', value: data.total }] }),
	filename: ({ from, to }) => `land-instrument-details_${from}_${to}`,
	renderPdf: renderLandInstrumentPdf,
	renderCsv: renderLandInstrumentCsv,
});
