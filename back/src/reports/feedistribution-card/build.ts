/**
 * Fee Distribution Card Payments: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display and adds a totals line. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { FeedistributionCardParams, FeedistributionCardRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type FeedistributionCardLine = {
	fee: string;
	amount: string;
};

export interface FeedistributionCardData {
	header: ReportHeader;
	lines: FeedistributionCardLine[];
	/** Totals line, or null when there are no lines. */
	totals: FeedistributionCardLine | null;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: FeedistributionCardParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: FeedistributionCardRow): FeedistributionCardLine {
	return {
		fee: row.Fee ?? '',
		amount: row.Amount == null ? '' : formatCurrency(toUnits(row.Amount)),
	};
}

/** Report totals, as a line (same keys). TODO(verify): the catalog's group/subtotal flags say which columns the legacy engine totalled. */
function totalsLine(rows: FeedistributionCardRow[]): FeedistributionCardLine {
	let amount = 0n;
	for (const row of rows) {
		amount += toUnits(row.Amount);
	}
	return {
		fee: 'Total:',
		amount: formatCurrency(amount),
	};
}

export function buildFeedistributionCardData(rows: FeedistributionCardRow[], params: FeedistributionCardParams, ctx: BuildContext): FeedistributionCardData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		totals: rows.length ? totalsLine(rows) : null,
	};
}
