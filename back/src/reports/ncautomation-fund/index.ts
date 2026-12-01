/**
 * NC Automation Fund Report (legacy RPT_NCAUTOMATION_FUND): the North Carolina Automation Enhancement & Preservation
 * Fund per deposit day: total deposits less excise tax, floodplain fees, 1.5% supplemental retirement, $25 per
 * marriage license and escrow credits, then 10% of the subject amount, with month and report totals. Used by NC
 * registers of deeds to compute the monthly fund transfer.
 * Legacy: CLedgerNCAutomationFundReport.vb + CDalLedger.GetNCAutomationFundData + ADRNCAutomationFund.
 * Gaps (data/gaps.json): nc-marriage-items (marriage-license count).
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, optionalText, parseDateRange, RECEIVER_PARAM } from '../shared/params';
import { buildAutomationFundData } from './build';
import { renderAutomationFundCsv } from './csv';
import { renderAutomationFundPdf } from './pdf';
import { query, type AutomationFundParams } from './query';

function parseParams(body: unknown): AutomationFundParams | string {
	const range = parseDateRange(body);
	if (typeof range === 'string') return range;
	const { receiver } = (body ?? {}) as Record<string, unknown>;
	return { ...range, receiver: optionalText(receiver) };
}

export const ncAutomationFundReport = defineReport({
	meta: {
		id: 'ncautomation-fund',
		title: 'NC Automation Fund Report',
		category: 'Distribution',
		description: 'Calculates the North Carolina automation fund amount from daily deposits and statutory deductions.',
		legacyName: 'NC Automation Fund Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: [...DATE_RANGE_PARAMS, RECEIVER_PARAM],
	parseParams,
	query,
	build: buildAutomationFundData,
	summary: (data) => ({
		rows: data.months.reduce((n, m) => n + m.days.length, 0),
		totals: [
			{ label: 'Total Deposit', value: data.reportTotal.totalDeposit },
			{ label: 'Total Subject', value: data.reportTotal.totalSubject },
			{ label: 'Automation Fund', value: data.reportTotal.automationFund },
		],
	}),
	filename: ({ from, to }) => `ncautomation-fund_${from}_${to}`,
	renderPdf: renderAutomationFundPdf,
	renderCsv: renderAutomationFundCsv,
});
