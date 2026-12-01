/**
 * Distribution By Pay Type Report (legacy RPT_DISTRUBUTION_BY_PAY_TYPE, catalog id 43): Splits each fee bucket by how it was paid (cash, check, ACH, card, escrow) for a date range; used for accounting distribution.
 *
 * Legacy data: catalog procedure for report id 43 (run `CALL GetCCSReports();` to get its SPName; the name in code is only a hint: Get_DistributionbyPayTypeReport (Harnett: Get_DistributionbyPayTypeReportNew)).
 * Legacy screen: ctlLedgerReports.vb `Case RPT_DISTRUBUTION_BY_PAY_TYPE`.
 * Legacy layout: none; the generic engine g_CCSReportRepository.ExecuteReport printed the rows from the catalog column specs → ../shared/pdf/genericTable.ts.
 * Gaps (data/gaps.json): legacy-procedures.
 * Check LedgerReportsEnabled.DistributionByPayType first: 0 means the county never used it.
 * Migrated legacy receipts need RcvReceiptPaymentItems populated for the allocation to work; check old dates.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildDistrubutionByPayTypeData } from './build';
import { renderDistrubutionByPayTypeCsv } from './csv';
import { renderDistrubutionByPayTypePdf } from './pdf';
import { query } from './query';

export const distrubutionByPayTypeReport = defineReport({
	meta: {
		id: 'distrubution-by-pay-type',
		title: 'Distribution By Pay Type Report',
		category: 'Distribution',
		description: 'Fee distribution totals broken out by payment type (cash, check, card, ACH, escrow) for a date range.',
		legacyName: 'Distribution By Pay Type Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildDistrubutionByPayTypeData,
	summary: (data) => ({ rows: data.lines.length, totals: [] }), // TODO(procedure): totals once the procedure is known
	filename: ({ from, to }) => `distrubution-by-pay-type_${from}_${to}`,
	renderPdf: renderDistrubutionByPayTypePdf,
	renderCsv: renderDistrubutionByPayTypeCsv,
});
