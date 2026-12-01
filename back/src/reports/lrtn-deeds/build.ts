/**
 * TN Deeds Report: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display and adds a totals line. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { LrtnDeedsParams, LrtnDeedsRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type LrtnDeedsLine = {
	recordDate: string;
	docNo: string;
	book: string;
	page: string;
	kind: string;
	grantor: string;
	grantee: string;
	amount: string;
};

export interface LrtnDeedsData {
	header: ReportHeader;
	lines: LrtnDeedsLine[];
	/** Totals line, or null when there are no lines. */
	totals: LrtnDeedsLine | null;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: LrtnDeedsParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: LrtnDeedsRow): LrtnDeedsLine {
	return {
		recordDate: row.RecordDate ? usDate(row.RecordDate) : '',
		docNo: row.DocNo ?? '',
		book: row.Book == null ? '' : String(row.Book),
		page: row.Page == null ? '' : String(row.Page),
		kind: row.Kind ?? '',
		grantor: row.Grantor ?? '',
		grantee: row.Grantee ?? '',
		amount: row.Amount == null ? '' : formatCurrency(toUnits(row.Amount)),
	};
}

/** Report totals, as a line (same keys). TODO(verify): the catalog's group/subtotal flags say which columns the legacy engine totalled. */
function totalsLine(rows: LrtnDeedsRow[]): LrtnDeedsLine {
	let amount = 0n;
	for (const row of rows) {
		amount += toUnits(row.Amount);
	}
	return {
		recordDate: 'Total:',
		docNo: '',
		book: '',
		page: '',
		kind: '',
		grantor: '',
		grantee: '',
		amount: formatCurrency(amount),
	};
}

export function buildLrtnDeedsData(rows: LrtnDeedsRow[], params: LrtnDeedsParams, ctx: BuildContext): LrtnDeedsData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		totals: rows.length ? totalsLine(rows) : null,
	};
}
