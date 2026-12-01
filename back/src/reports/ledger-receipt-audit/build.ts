/**
 * DRAFT. Receipt Audit Report: rows → printed lines. PURE: no I/O, no SQL, no PDF.
 * The legacy app printed the procedure rows as they came (generic engine), so this is a pass-through.
 * TODO(procedure): format values like the catalog column specs (currency, dates) and add the engine's group subtotals, once the procedure and its catalog columns are known.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { LedgerReceiptAuditParams, LedgerReceiptAuditRow } from './query';

/** One printed row: every column as a display-ready string. */
export type LedgerReceiptAuditLine = Record<keyof LedgerReceiptAuditRow, string>;

export interface LedgerReceiptAuditData {
	header: ReportHeader;
	lines: LedgerReceiptAuditLine[];
}

/** Date line under the county header. TODO(layout): the generic engine's wording and separator. */
export function rangeLine({ from, to }: LedgerReceiptAuditParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

function toLine(row: LedgerReceiptAuditRow): LedgerReceiptAuditLine {
	return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v == null ? '' : String(v)])) as LedgerReceiptAuditLine;
}

/**
 * Legacy ReportDataManipulation.AddSpacingReceiptAuditReport(dt, "ReceiptNumber", "NORMAL"): a blank row
 * between receipts, so each receipt's changes print as a block.
 */
function withReceiptSpacing(lines: LedgerReceiptAuditLine[]): LedgerReceiptAuditLine[] {
	return lines.flatMap((line, i) =>
		i > 0 && line.ReceiptNumber !== lines[i - 1].ReceiptNumber ? [blankLine(line), line] : [line],
	);
}

const blankLine = (shape: LedgerReceiptAuditLine) => Object.fromEntries(Object.keys(shape).map((k) => [k, ''])) as LedgerReceiptAuditLine;

export function buildLedgerReceiptAuditData(rows: LedgerReceiptAuditRow[], params: LedgerReceiptAuditParams, ctx: BuildContext): LedgerReceiptAuditData {
	return { header: reportHeader(ctx, rangeLine(params)), lines: withReceiptSpacing(rows.map(toLine)) };
}
