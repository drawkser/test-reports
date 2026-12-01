/**
 * DRAFT. Fee Distribution Summary Report: rows → printed lines. PURE: no I/O, no SQL, no PDF.
 * The legacy app printed the procedure rows as they came (generic engine), so this is a pass-through.
 * TODO(procedure): format values like the catalog column specs (currency, dates) and add the engine's group subtotals, once the procedure and its catalog columns are known.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { FeeDistributionSummaryParams, FeeDistributionSummaryRow } from './query';

/** One printed row: every column as a display-ready string. */
export type FeeDistributionSummaryLine = Record<keyof FeeDistributionSummaryRow, string>;

export interface FeeDistributionSummaryData {
	header: ReportHeader;
	lines: FeeDistributionSummaryLine[];
}

/** Date line under the county header. TODO(layout): the generic engine's wording and separator. */
export function rangeLine({ from, to }: FeeDistributionSummaryParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

function toLine(row: FeeDistributionSummaryRow): FeeDistributionSummaryLine {
	return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v == null ? '' : String(v)])) as FeeDistributionSummaryLine;
}

export function buildFeeDistributionSummaryData(rows: FeeDistributionSummaryRow[], params: FeeDistributionSummaryParams, ctx: BuildContext): FeeDistributionSummaryData {
	return { header: reportHeader(ctx, rangeLine(params)), lines: rows.map(toLine) };
}
