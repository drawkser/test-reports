/**
 * DRAFT. Document Flow Report: rows → printed lines. PURE: no I/O, no SQL, no PDF.
 * The legacy app printed the procedure rows as they came (generic engine), so this is a pass-through.
 * TODO(procedure): port ReportDataManipulation.DataFlowReport (pivot of the result sets into Col1..ColN) here.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { LedgerDocumentFlowParams, LedgerDocumentFlowRow } from './query';

/** One printed row: every column as a display-ready string. */
export type LedgerDocumentFlowLine = Record<keyof LedgerDocumentFlowRow, string>;

export interface LedgerDocumentFlowData {
	header: ReportHeader;
	lines: LedgerDocumentFlowLine[];
}

/** Date line under the county header. TODO(layout): the generic engine's wording and separator. */
export function rangeLine({ from, to }: LedgerDocumentFlowParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

function toLine(row: LedgerDocumentFlowRow): LedgerDocumentFlowLine {
	return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v == null ? '' : String(v)])) as LedgerDocumentFlowLine;
}

export function buildLedgerDocumentFlowData(rows: LedgerDocumentFlowRow[], params: LedgerDocumentFlowParams, ctx: BuildContext): LedgerDocumentFlowData {
	return { header: reportHeader(ctx, rangeLine(params)), lines: rows.map(toLine) };
}
