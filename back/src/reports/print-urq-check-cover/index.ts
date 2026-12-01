/**
 * Print Check Leader Page (legacy RPT_PRINT_URQ_CHECK_COVER): NOT A REPORT. Prints a fixed QR-code page
 * ("CCS Check Leader Page") that check scanners use to separate check batches. No data is read.
 * Legacy: ctlLedgerReports.vb + modGlobalObjects.vb (QR engine → CheckLeaderPage.png → portrait printer).
 * Gap: not-a-report.
 *
 * RECOMMENDATION: if NXT check scanning still needs a batch separator, serve it as a static PDF download in NXT;
 * otherwise remove it from the catalog.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { buildCheckLeaderData } from './build';
import { renderCheckLeaderCsv } from './csv';
import { renderCheckLeaderPdf } from './pdf';
import { query, type CheckLeaderParams } from './query';

export const printUrqCheckCoverReport = defineReport({
	meta: {
		id: 'print-urq-check-cover',
		title: 'Print Check Leader Page',
		category: 'Receipts',
		description: 'Prints a fixed QR-code leader page for check batches.',
		legacyName: 'Print Check Leader Page',
		formats: ['pdf'],
		status: 'draft',
	},
	params: [],
	parseParams: (): CheckLeaderParams => ({}),
	query,
	build: buildCheckLeaderData,
	summary: () => ({ rows: 1, totals: [] }),
	filename: () => 'check-leader-page',
	renderPdf: renderCheckLeaderPdf,
	renderCsv: renderCheckLeaderCsv,
});
