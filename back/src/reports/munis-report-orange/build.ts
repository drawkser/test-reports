/**
 * DRAFT. Export Deposit Data For Finance: rows → printed lines. PURE: no I/O, no SQL, no PDF.
 * The legacy app printed the procedure rows as they came (generic engine), so this is a pass-through.
 * TODO(procedure): format values like the catalog column specs (currency, dates) and add the engine's group subtotals, once the procedure and its catalog columns are known.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { MunisReportOrangeParams, MunisReportOrangeRow } from './query';

/** One printed row: every column as a display-ready string. */
export type MunisReportOrangeLine = Record<keyof MunisReportOrangeRow, string>;

export interface MunisReportOrangeData {
	header: ReportHeader;
	lines: MunisReportOrangeLine[];
}

/** Date line under the county header. TODO(layout): the generic engine's wording and separator. */
export function rangeLine({ from, to }: MunisReportOrangeParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

function toLine(row: MunisReportOrangeRow): MunisReportOrangeLine {
	return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v == null ? '' : String(v)])) as MunisReportOrangeLine;
}

export function buildMunisReportOrangeData(rows: MunisReportOrangeRow[], params: MunisReportOrangeParams, ctx: BuildContext): MunisReportOrangeData {
	return { header: reportHeader(ctx, rangeLine(params)), lines: rows.map(toLine) };
}
