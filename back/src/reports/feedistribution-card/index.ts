/**
 * Fee Distribution Card Payments (legacy RPT_FEEDISTRIBUTION_CARD, catalog id 65).
 * Fee distribution limited to card payments: which fee buckets card money paid for.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_FEEDISTRIBUTION_CARD` (line ~2765) calls the procedure as
 * `<SPName>(FromDate, ToDate)` and prints the result with the generic table engine (CCSControls
 * ExecuteReport; no .Designer.vb layout). The code names no procedure: it is only the catalog SPName for
 * report 65 (`CALL GetCCSReports()`, gap report-catalog).
 *
 * Gaps (data/gaps.json): report-catalog, legacy-procedures.
 * County: Deployed county is Gaston, NC: check legacy LedgerReportsEnabled.FeeDistributionCard in Gaston's
 * DB first; if it is 0, Gaston never used this report.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import { buildFeedistributionCardData } from './build';
import { renderFeedistributionCardCsv } from './csv';
import { renderFeedistributionCardPdf } from './pdf';
import { query } from './query';

export const feedistributionCardReport = defineReport({
	meta: {
		id: 'feedistribution-card',
		title: 'Fee Distribution Card Payments',
		category: 'Distribution',
		description: 'Breaks down fee distributions associated with credit-card payments.',
		legacyName: 'Fee Distribution Card Payments',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: DATE_RANGE_PARAMS,
	parseParams: parseDateRange,
	query,
	build: buildFeedistributionCardData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Amount', value: data.totals.amount }] : [] }),
	filename: ({ from, to }) => `feedistribution-card_${from}_${to}`,
	renderPdf: renderFeedistributionCardPdf,
	renderCsv: renderFeedistributionCardCsv,
});
