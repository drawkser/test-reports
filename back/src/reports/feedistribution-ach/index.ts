/**
 * Fee Distribution ACH Payments (legacy RPT_FEEDISTRIBUTION_ACH, catalog id 66).
 * Fee distribution limited to ACH payments: which fee buckets ACH (eRecording vendor) money paid for.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_FEEDISTRIBUTION_ACH` (line ~2722) calls the procedure as
 * `<SPName>(FromDate, ToDate)` and prints the result with the generic table engine (CCSControls
 * ExecuteReport; no .Designer.vb layout). The code names no procedure: it is only the catalog SPName for
 * report 66 (`CALL GetCCSReports()`, gap report-catalog).
 *
 * Gaps (data/gaps.json): report-catalog, legacy-procedures.
 * County: Deployed county is Gaston, NC: check legacy LedgerReportsEnabled.FeeDistributionACH in Gaston's
 * DB first; if it is 0, Gaston never used this report.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import type { ParamDef } from '../types';
import { buildFeedistributionAchData } from './build';
import { renderFeedistributionAchCsv } from './csv';
import { renderFeedistributionAchPdf } from './pdf';
import { query, type FeedistributionAchParams } from './query';

/**
 * Legacy screen inputs: a "By Date" / "By Transaction ID" option (optRangeType) and two ranges. The screen sends
 * whichever range is selected in the same FromDate/ToDate arguments.
 */
const PARAMS: ParamDef[] = [
	{
		name: 'rangeType',
		label: 'Range Type',
		type: 'select',
		required: true,
		options: [
			{ value: 'date', label: 'By Date' },
			{ value: 'id', label: 'By Transaction ID' },
		],
	},
	...DATE_RANGE_PARAMS.map((p) => ({ ...p, required: false })),
	// TODO(params): legacy transaction ids are legacy ReceiptItemIDs, which are not NXT RcvReceiptItems.Id values;
	// ID mode needs an id mapping (RcvReceipts.CcsId is per receipt, not per item) or must be dropped (ask the business).
	{ name: 'fromId', label: 'From Transaction ID', type: 'text', required: false, description: 'By Transaction ID: first id' },
	{ name: 'toId', label: 'To Transaction ID', type: 'text', required: false, description: 'By Transaction ID: last id' },
];

const isWholeNumber = (value: unknown): value is string => typeof value === 'string' && /^\d+$/.test(value);

function parseParams(body: unknown): FeedistributionAchParams | string {
	const { rangeType = 'date', fromId, toId } = (body ?? {}) as Record<string, unknown>;
	if (rangeType === 'id') {
		if (!isWholeNumber(fromId) || !isWholeNumber(toId)) return '`fromId` and `toId` must be whole numbers';
		if (BigInt(fromId) > BigInt(toId)) return '`fromId` must be less than or equal to `toId`';
		return { rangeType, from: fromId, to: toId };
	}
	if (rangeType !== 'date') return '`rangeType` must be "date" or "id"';
	const range = parseDateRange(body);
	return typeof range === 'string' ? range : { rangeType, ...range };
}

export const feedistributionAchReport = defineReport({
	meta: {
		id: 'feedistribution-ach',
		title: 'Fee Distribution ACH Payments',
		category: 'Distribution',
		description: 'Breaks down fee distributions associated with ACH payments.',
		legacyName: 'Fee Distribution ACH Payments',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: PARAMS,
	parseParams,
	query,
	build: buildFeedistributionAchData,
	summary: (data) => ({ rows: data.lines.length, totals: data.totals ? [{ label: 'Amount', value: data.totals.amount }] : [] }),
	filename: ({ rangeType, from, to }) => `feedistribution-ach_${rangeType === 'id' ? 'id_' : ''}${from}_${to}`,
	renderPdf: renderFeedistributionAchPdf,
	renderCsv: renderFeedistributionAchCsv,
});
