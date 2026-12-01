/**
 * Data Backup Report (legacy RPT_DATA_EXPORT): history of Workstation data backups/exports in a date range
 * (date, export type, description, user, output location). Legacy: CDataBackupLog.vb + ADRDataExport.
 *
 * RECOMMENDATION: retire it. NXT has no user-run export/backup feature, so there is no log to print
 * (gap: backup-log). Only keep it if auditors need the legacy DataBackupLog history migrated as read-only data.
 * The query is a no-rows placeholder; see "Build guide" in the app.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildDataExportData } from './build';
import { renderDataExportCsv } from './csv';
import { renderDataExportPdf } from './pdf';
import { query } from './query';

export const dataExportReport = defineReport({
	meta: {
		id: 'data-export',
		title: 'Data Backup Report',
		category: 'Utilities',
		description: 'Prints a history of backup and export operations.',
		legacyName: 'Data Backup Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildDataExportData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }),
	filename: ({ from, to }) => `data-export_${from}_${to}`,
	renderPdf: renderDataExportPdf,
	renderCsv: renderDataExportCsv,
});
