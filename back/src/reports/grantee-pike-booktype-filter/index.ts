/**
 * Grantee Report - Pike, KY (legacy RPT_GRANTEE_PIKE_BOOKTYPE_FILTER): the Grantee report filtered by book type,
 * with the grantor shown beside mortgages. The legacy menu id is registered but never dispatched, so it never ran.
 * Legacy: CLedgerPikeKyGranteeReport.vb (m_ReportType branch) + ADRLedgerPikeKYGranteeReport.
 * Gaps (data/gaps.json): state-fees (same as grantee). build.ts / pdf.ts / csv.ts reuse ../grantee.
 *
 * RECOMMENDATION: drop it from the catalog unless Pike County asks for it.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseStationReceiverParams, STATION_RECEIVER_PARAMS } from '../shared/params';
import { buildPikeGranteeData } from './build';
import { renderPikeGranteeCsv } from './csv';
import { renderPikeGranteePdf } from './pdf';
import { query, type PikeGranteeParams } from './query';

function parseParams(body: unknown): PikeGranteeParams | string {
	const base = parseStationReceiverParams(body);
	if (typeof base === 'string') return base;
	const { bookTypes } = (body ?? {}) as Record<string, unknown>;
	// "DEED, MORTGAGE" → "DEED,MORTGAGE" (FIND_IN_SET needs no spaces). Legacy upper-cased the list.
	const list = typeof bookTypes === 'string' ? bookTypes.split(',').map((b) => b.trim().toUpperCase()).filter(Boolean) : [];
	return { ...base, bookTypes: list.join(',') };
}

export const granteePikeBooktypeFilterReport = defineReport({
	meta: {
		id: 'grantee-pike-booktype-filter',
		title: 'Grantee Report - Pike, KY',
		category: 'County-specific',
		description: 'Defines a Pike-style grantee listing with a book-type filter and grantor shown for mortgages. (Pike, KY)',
		legacyName: 'Grantee Report - Pike, KY',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: [
		...DATE_RANGE_PARAMS,
		...STATION_RECEIVER_PARAMS,
		// TODO(params): legacy intended a book-type multi-select (BookTypes.BookName); a comma-separated text here.
		{ name: 'bookTypes', label: 'Book Types', type: 'text', required: false, description: 'Comma-separated book names (blank = all)' },
	],
	parseParams,
	query,
	build: buildPikeGranteeData,
	summary: (data) => ({
		rows: data.itemCount,
		totals: [
			{ label: 'Doc Tax', value: data.reportTotals.tax },
			{ label: 'Clerk Fee', value: data.reportTotals.clerkFee },
			{ label: 'State Fee', value: data.reportTotals.stateFee },
		],
	}),
	filename: ({ from, to }) => `grantee-pike-booktype-filter_${from}_${to}`,
	renderPdf: renderPikeGranteePdf,
	renderCsv: renderPikeGranteeCsv,
});
