/**
 * All Changes: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { AllchangesParams, AllchangesRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type AllchangesLine = {
	changeDate: string;
	source: string;
	recordKey: string;
	userName: string;
	fieldChanged: string;
	originalValue: string;
	newValue: string;
};

export interface AllchangesData {
	header: ReportHeader;
	lines: AllchangesLine[];
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: AllchangesParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: AllchangesRow): AllchangesLine {
	return {
		changeDate: row.ChangeDate ?? '',
		source: row.Source ?? '',
		recordKey: row.RecordKey ?? '',
		userName: row.UserName ?? '',
		fieldChanged: row.FieldChanged ?? '',
		originalValue: row.OriginalValue ?? '',
		newValue: row.NewValue ?? '',
	};
}

export function buildAllchangesData(rows: AllchangesRow[], params: AllchangesParams, ctx: BuildContext): AllchangesData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
	};
}
