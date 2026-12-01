/**
 * Index Audit Report (legacy RPT_INDEX_WORK_AUDIT): per document indexed in a date range, who indexed, re-keyed and
 * reviewed it, followed by the document's field-level change audit. Used by indexing supervisors for quality control.
 * Legacy: CLedgerIndexWorkAuditReport.vb + CDALWorkflow.GetWorkAuditReportRS + ADRIndexWorkAuditReport.
 * Gaps (data/gaps.json): indexing-history (legacy history not migrated; change audit must be rebuilt from NXT snapshots).
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildIndexWorkAuditData } from './build';
import { renderIndexWorkAuditCsv } from './csv';
import { renderIndexWorkAuditPdf } from './pdf';
import { query } from './query';

export const indexWorkAuditReport = defineReport({
	meta: {
		id: 'index-work-audit',
		title: 'Index Audit Report',
		category: 'Indexing',
		description: 'Shows documents with indexer, rekeyer, reviewer and field-change audit details.',
		legacyName: 'Index Audit Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS, // legacy From / To indexing date
	parseParams: parseDateRange,
	query,
	build: buildIndexWorkAuditData,
	summary: (data) => ({ rows: data.documentCount, totals: [] }),
	filename: ({ from, to }) => `index-work-audit_${from}_${to}`,
	renderPdf: renderIndexWorkAuditPdf,
	renderCsv: renderIndexWorkAuditCsv,
});
