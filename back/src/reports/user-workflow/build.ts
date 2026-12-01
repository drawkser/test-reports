/**
 * DRAFT. User Workflow Statistics: rows → printed lines. PURE: no I/O, no SQL, no PDF.
 * The legacy app printed the procedure rows as they came (generic engine), so this is a pass-through.
 * TODO(procedure): format values like the catalog column specs (currency, dates) and add the engine's group subtotals, once the procedure and its catalog columns are known.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { UserWorkflowParams, UserWorkflowRow } from './query';

/** One printed row: every column as a display-ready string. */
export type UserWorkflowLine = Record<keyof UserWorkflowRow, string>;

export interface UserWorkflowData {
	header: ReportHeader;
	lines: UserWorkflowLine[];
}

/** Date line under the county header. TODO(layout): the generic engine's wording and separator. */
export function rangeLine({ from, to }: UserWorkflowParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

function toLine(row: UserWorkflowRow): UserWorkflowLine {
	return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v == null ? '' : String(v)])) as UserWorkflowLine;
}

export function buildUserWorkflowData(rows: UserWorkflowRow[], params: UserWorkflowParams, ctx: BuildContext): UserWorkflowData {
	return { header: reportHeader(ctx, rangeLine(params)), lines: rows.map(toLine) };
}
