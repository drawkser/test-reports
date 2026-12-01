/**
 * Recorded Vital Record Counts (legacy RPT_VITAL_RECORD_RECORDED_COUNT, catalog id 44): Counts of vital records (births, deaths, marriages, military discharges) recorded in a period.
 *
 * Legacy data: catalog procedure for report id 44 (run `CALL GetCCSReports();` to get its SPName; the name in code is only a hint: GetVitalCountReport).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_VITAL_RECORD_RECORDED_COUNT`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): legacy-procedures.
 * Check LedgerReportsEnabled.VitalRecordCount first: 0 means the county never used it.
 * Legacy source: VitalRecordRecorded (VitalType, RecordedDate, Number_Pages, IsVoid) written by CDALVitalRecords.SaveRecordedVitalRecord.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildVitalRecordRecordedCountData } from './build';
import { renderVitalRecordRecordedCountCsv } from './csv';
import { renderVitalRecordRecordedCountPdf } from './pdf';
import { query } from './query';

export const vitalRecordRecordedCountReport = defineReport({
	meta: {
		id: 'vital-record-recorded-count',
		title: 'Recorded Vital Record Counts',
		category: 'Vital Records',
		description: 'Counts of vital records (births, deaths, marriages, etc.) recorded in a date range.',
		legacyName: 'Recorded Vital Record Counts',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildVitalRecordRecordedCountData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `vital-record-recorded-count_${from}_${to}`,
	renderPdf: renderVitalRecordRecordedCountPdf,
	renderCsv: renderVitalRecordRecordedCountCsv,
});
