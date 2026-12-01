/**
 * Receipt Audit Report - Witness: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (after the spacing step below), so this
 * only formats each value for display. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { LedgerReceiptAuditWitnessParams, LedgerReceiptAuditWitnessRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type LedgerReceiptAuditWitnessLine = {
	changeDate: string;
	receiptNumber: string;
	receiptItemId: string;
	station: string;
	userName: string;
	witness: string;
	tableChanged: string;
	fieldChanged: string;
	originalValue: string;
	newValue: string;
	reason: string;
};

export interface LedgerReceiptAuditWitnessData {
	header: ReportHeader;
	lines: LedgerReceiptAuditWitnessLine[];
	/** Audit rows (lines also holds blank spacer rows). */
	changeCount: number;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: LedgerReceiptAuditWitnessParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: LedgerReceiptAuditWitnessRow): LedgerReceiptAuditWitnessLine {
	return {
		changeDate: row.ChangeDate ?? '',
		receiptNumber: row.ReceiptNumber ?? '',
		receiptItemId: row.ReceiptItemId == null ? '' : String(row.ReceiptItemId),
		station: row.Station ?? '',
		userName: row.UserName ?? '',
		witness: row.Witness ?? '',
		tableChanged: row.TableChanged ?? '',
		fieldChanged: row.FieldChanged ?? '',
		originalValue: row.OriginalValue ?? '',
		newValue: row.NewValue ?? '',
		reason: row.Reason ?? '',
	};
}

const BLANK_LINE: LedgerReceiptAuditWitnessLine = {
	changeDate: '',
	receiptNumber: '',
	receiptItemId: '',
	station: '',
	userName: '',
	witness: '',
	tableChanged: '',
	fieldChanged: '',
	originalValue: '',
	newValue: '',
	reason: '',
};

/**
 * Legacy ReportDataManipulation.AddSpacingReceiptAuditReport(dt, "ReceiptNumber", "WITNESS") ran on the
 * procedure's rows before printing. It lives in CCSControls.dll (binary, not in the source tree).
 * TODO(verify): assumed to insert a blank row whenever ReceiptNumber changes; decompile it or compare with a
 * legacy printout (it may also blank repeated receipt columns).
 */
function withReceiptSpacing(lines: LedgerReceiptAuditWitnessLine[]): LedgerReceiptAuditWitnessLine[] {
	const spaced: LedgerReceiptAuditWitnessLine[] = [];
	lines.forEach((line, i) => {
		if (i > 0 && line.receiptNumber !== lines[i - 1].receiptNumber) spaced.push(BLANK_LINE);
		spaced.push(line);
	});
	return spaced;
}

export function buildLedgerReceiptAuditWitnessData(rows: LedgerReceiptAuditWitnessRow[], params: LedgerReceiptAuditWitnessParams, ctx: BuildContext): LedgerReceiptAuditWitnessData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: withReceiptSpacing(rows.map(toLine)),
		changeCount: rows.length,
	};
}
