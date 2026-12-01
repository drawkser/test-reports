/**
 * Credit Card Activity (legacy RPT_CREDIT_CARD_ACTIVITY): card payments per processing day with
 * transaction date and bank transfer reference, daily totals and a report total; used to reconcile the
 * card processor's deposit.
 *
 * Legacy data: procedure Get_CreditCardReport, called by name (not through the catalog).
 * Legacy logic: CLedgerCreditCardReport.vb (manipulateData → build.ts). Layout: ADRLedgerCreditCards.
 * Legacy screen: ctlLedgerReports.vb `Case RPT_CREDIT_CARD_ACTIVITY`.
 * Gaps (data/gaps.json): legacy-procedures, card-processor.
 *
 * TODO(params): legacy also has a receipt-number range mode (prints "<from> to <to>" as the range line);
 * only the date range is ported. Station is free text here (legacy: "This Station" radio button).
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import type { ParamDef } from '../types';
import { buildCreditCardData } from './build';
import { renderCreditCardCsv } from './csv';
import { renderCreditCardPdf } from './pdf';
import { query, type CreditCardParams } from './query';

const PARAMS: ParamDef[] = [
	...DATE_RANGE_PARAMS,
	{ name: 'station', label: 'Station', type: 'text', required: false, description: 'Station id (empty = all stations)' },
	{ name: 'receiver', label: 'Receiver', type: 'text', required: false, description: 'Receiver user name (empty = all receivers)' },
];

function parseParams(body: unknown): CreditCardParams | string {
	const range = parseDateRange(body);
	if (typeof range === 'string') return range;
	const { station = '', receiver = '' } = (body ?? {}) as Record<string, unknown>;
	if (typeof station !== 'string' || !/^\d*$/.test(station.trim())) return '`station` must be a station number';
	if (typeof receiver !== 'string') return '`receiver` must be text';
	// Legacy sends 0 (CStr(lngStationID)) when "All Stations" is picked.
	return { ...range, station: station.trim() || '0', receiver: receiver.trim() };
}

export const creditCardActivityReport = defineReport({
	meta: {
		id: 'credit-card-activity',
		title: 'Credit Card Activity',
		category: 'Payments',
		description: 'Lists credit card transactions per receipt with transaction date, bank transfer reference and amount, with daily and report totals.',
		legacyName: 'Credit Card Activity',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: PARAMS,
	parseParams,
	query,
	build: buildCreditCardData,
	summary: (data) => ({ rows: data.transactionCount, totals: [{ label: 'Report Total', value: data.reportTotal }] }),
	filename: ({ from, to }) => `credit-card-activity_${from}_${to}`,
	renderPdf: renderCreditCardPdf,
	renderCsv: renderCreditCardCsv,
});
