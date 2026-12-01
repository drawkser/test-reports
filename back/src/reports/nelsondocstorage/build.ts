/**
 * Nelson Doc Storage: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display and adds a totals line. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { NelsondocstorageParams, NelsondocstorageRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type NelsondocstorageLine = {
	receiptDay: string;
	receiptNumber: string;
	docNo: string;
	docType: string;
	docStorageFee: string;
};

export interface NelsondocstorageData {
	header: ReportHeader;
	lines: NelsondocstorageLine[];
	/** Totals line, or null when there are no lines. */
	totals: NelsondocstorageLine | null;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: NelsondocstorageParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: NelsondocstorageRow): NelsondocstorageLine {
	return {
		receiptDay: row.ReceiptDay ? usDate(row.ReceiptDay) : '',
		receiptNumber: row.ReceiptNumber ?? '',
		docNo: row.DocNo ?? '',
		docType: row.DocType ?? '',
		docStorageFee: row.DocStorageFee == null ? '' : formatCurrency(toUnits(row.DocStorageFee)),
	};
}

/** Report totals, as a line (same keys). TODO(verify): the catalog's group/subtotal flags say which columns the legacy engine totalled. */
function totalsLine(rows: NelsondocstorageRow[]): NelsondocstorageLine {
	let docStorageFee = 0n;
	for (const row of rows) {
		docStorageFee += toUnits(row.DocStorageFee);
	}
	return {
		receiptDay: 'Total:',
		receiptNumber: '',
		docNo: '',
		docType: '',
		docStorageFee: formatCurrency(docStorageFee),
	};
}

export function buildNelsondocstorageData(rows: NelsondocstorageRow[], params: NelsondocstorageParams, ctx: BuildContext): NelsondocstorageData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		totals: rows.length ? totalsLine(rows) : null,
	};
}
