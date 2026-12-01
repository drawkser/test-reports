/**
 * TEMPLATE: copy this folder to `reports/<report-id>/` and replace every TODO. See ../README.md
 * ("Header of index.ts"). This file is wiring only: no SQL, no math, no drawing.
 *
 * TODO: <Title> (legacy RPT_X[, catalog id N]): what one run shows, and who uses it.
 *
 * Legacy: TODO <CLedgerXxxReport.vb> (data + logic) + <ADRLedgerXxx.Designer.vb> (layout).
 * Gaps (data/gaps.json): TODO <ids>, or none.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildTemplateData } from './build';
import { renderTemplateCsv } from './csv';
import { renderTemplatePdf } from './pdf';
import { query } from './query';

export const templateReport = defineReport({
	meta: {
		id: 'template', // TODO: the folder name = the id of this report in data/unavailable.json
		title: 'Template Report', // TODO: legacy report title, exactly as printed
		category: 'Ledger', // TODO: same category as in data/unavailable.json
		description: 'TODO: one sentence for the catalog.',
		legacyName: 'TODO: name in the old CCS Workstation',
		formats: ['pdf', 'csv'],
		// "draft" until every TODO(data|procedure|layout|verify) is resolved. Then change to "ready":
		// that one line publishes the report and hides its "unavailable" catalog entry.
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS, // TODO(params): extra filters → own ParamDef[] + parseParams
	parseParams: parseDateRange,
	query,
	build: buildTemplateData,
	summary: (data) => ({ rows: data.lines.length, totals: [{ label: 'Total', value: data.grandTotal }] }),
	filename: ({ from, to }) => `template_${from}_${to}`, // TODO: `<report-id>_${from}_${to}`
	renderPdf: renderTemplatePdf,
	renderCsv: renderTemplateCsv,
});
