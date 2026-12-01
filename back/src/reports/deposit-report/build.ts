/**
 * DRAFT. Deposit Report: rows → printed lines. PURE: no I/O, no SQL, no PDF.
 * The legacy app printed the procedure rows as they came (generic engine), so this is a pass-through.
 * TODO(procedure): format values like the catalog column specs (currency, dates) and add the engine's group subtotals, once the procedure and its catalog columns are known.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { DepositReportParams, DepositReportRow } from './query';

/** One printed row: every column as a display-ready string. */
export type DepositReportLine = Record<keyof DepositReportRow, string>;

export interface DepositReportData {
	header: ReportHeader;
	lines: DepositReportLine[];
}

/** Date line under the county header. TODO(layout): the generic engine's wording and separator. */
export function rangeLine({ from, to }: DepositReportParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

function toLine(row: DepositReportRow): DepositReportLine {
	return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v == null ? '' : String(v)])) as DepositReportLine;
}

export function buildDepositReportData(rows: DepositReportRow[], params: DepositReportParams, ctx: BuildContext): DepositReportData {
	return { header: reportHeader(ctx, rangeLine(params)), lines: rows.map(toLine) };
}
