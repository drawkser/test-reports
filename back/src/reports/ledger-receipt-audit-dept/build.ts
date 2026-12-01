/**
 * Receipt Audit Report - Department: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (after the spacing step below), so this
 * only formats each value for display. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { LedgerReceiptAuditDeptParams, LedgerReceiptAuditDeptRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type LedgerReceiptAuditDeptLine = {
	changeDate: string;
	receiptNumber: string;
	receiptItemId: string;
	station: string;
	userName: string;
	tableChanged: string;
	fieldChanged: string;
	originalValue: string;
	newValue: string;
	reason: string;
};

export interface LedgerReceiptAuditDeptData {
	header: ReportHeader;
	lines: LedgerReceiptAuditDeptLine[];
	/** Audit rows (lines also holds blank spacer rows). */
	changeCount: number;
}

/** Lines under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to, department, location }: LedgerReceiptAuditDeptParams): string {
	return `${usDate(from)} - ${usDate(to)}   Department ${department}, Location ${location}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: LedgerReceiptAuditDeptRow): LedgerReceiptAuditDeptLine {
	return {
		changeDate: row.ChangeDate ?? '',
		receiptNumber: row.ReceiptNumber ?? '',
		receiptItemId: row.ReceiptItemId == null ? '' : String(row.ReceiptItemId),
		station: row.Station ?? '',
		userName: row.UserName ?? '',
		tableChanged: row.TableChanged ?? '',
		fieldChanged: row.FieldChanged ?? '',
		originalValue: row.OriginalValue ?? '',
		newValue: row.NewValue ?? '',
		reason: row.Reason ?? '',
	};
}

const BLANK_LINE: LedgerReceiptAuditDeptLine = {
	changeDate: '',
	receiptNumber: '',
	receiptItemId: '',
	station: '',
	userName: '',
	tableChanged: '',
	fieldChanged: '',
	originalValue: '',
	newValue: '',
	reason: '',
};

/**
 * Legacy ReportDataManipulation.AddSpacingReceiptAuditReport(dt, "ReceiptNumber", "DEPT") ran on the
 * procedure's rows before printing. It lives in CCSControls.dll (binary, not in the source tree).
 * TODO(verify): assumed to insert a blank row whenever ReceiptNumber changes; decompile it or compare with a
 * legacy printout (it may also blank repeated receipt columns).
 */
function withReceiptSpacing(lines: LedgerReceiptAuditDeptLine[]): LedgerReceiptAuditDeptLine[] {
	const spaced: LedgerReceiptAuditDeptLine[] = [];
	lines.forEach((line, i) => {
		if (i > 0 && line.receiptNumber !== lines[i - 1].receiptNumber) spaced.push(BLANK_LINE);
		spaced.push(line);
	});
	return spaced;
}

export function buildLedgerReceiptAuditDeptData(rows: LedgerReceiptAuditDeptRow[], params: LedgerReceiptAuditDeptParams, ctx: BuildContext): LedgerReceiptAuditDeptData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: withReceiptSpacing(rows.map(toLine)),
		changeCount: rows.length,
	};
}
