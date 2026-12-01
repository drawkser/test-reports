/**
 * Additional Index Amount: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display and adds a totals line. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { IndexAmountParams, IndexAmountRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type IndexAmountLine = {
	recordDate: string;
	docNo: string;
	kind: string;
	book: string;
	page: string;
	amount: string;
	consideration: string;
	recordedAmount: string;
};

export interface IndexAmountData {
	header: ReportHeader;
	lines: IndexAmountLine[];
	/** Totals line, or null when there are no lines. */
	totals: IndexAmountLine | null;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: IndexAmountParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: IndexAmountRow): IndexAmountLine {
	return {
		recordDate: row.RecordDate ? usDate(row.RecordDate) : '',
		docNo: row.DocNo ?? '',
		kind: row.Kind ?? '',
		book: row.Book == null ? '' : String(row.Book),
		page: row.Page == null ? '' : String(row.Page),
		amount: row.Amount == null ? '' : formatCurrency(toUnits(row.Amount)),
		consideration: row.Consideration == null ? '' : formatCurrency(toUnits(row.Consideration)),
		recordedAmount: row.RecordedAmount == null ? '' : formatCurrency(toUnits(row.RecordedAmount)),
	};
}

/** Report totals, as a line (same keys). TODO(verify): the catalog's group/subtotal flags say which columns the legacy engine totalled. */
function totalsLine(rows: IndexAmountRow[]): IndexAmountLine {
	let amount = 0n;
	let consideration = 0n;
	let recordedAmount = 0n;
	for (const row of rows) {
		amount += toUnits(row.Amount);
		consideration += toUnits(row.Consideration);
		recordedAmount += toUnits(row.RecordedAmount);
	}
	return {
		recordDate: 'Total:',
		docNo: '',
		kind: '',
		book: '',
		page: '',
		amount: formatCurrency(amount),
		consideration: formatCurrency(consideration),
		recordedAmount: formatCurrency(recordedAmount),
	};
}

export function buildIndexAmountData(rows: IndexAmountRow[], params: IndexAmountParams, ctx: BuildContext): IndexAmountData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		totals: rows.length ? totalsLine(rows) : null,
	};
}
