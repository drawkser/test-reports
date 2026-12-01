/**
 * DRAFT. Ledger Quick Summary: rows → the legacy printed recordset. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerReportSummary.vb manipulateQuickData() and its handle* helpers. Shared with the rollup
 * (`rollup: true` = no per-day rows and no daily totals, like legacy m_Parms.IsRollup).
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { QuickSummaryParams, QuickSummaryRow } from './query';

/** One record of the legacy recordset (field names as in ADRLedgerQuickSummaryReport). All optional. */
export interface QuickSummaryLine {
	category?: string;
	rDate?: string;
	genericHeader?: string;
	code?: string;
	name?: string;
	count?: string;
	totals?: string;
	lineTotal?: string;
	fee1?: string;
	fee2?: string;
	fee3?: string;
	fee4?: string;
	/** Fee column headings, printed on the book's first record. */
	feeL1?: string;
	feeL2?: string;
	feeL3?: string;
	feeL4?: string;
}

export interface QuickSummaryData {
	header: ReportHeader;
	lines: QuickSummaryLine[];
	rollup: boolean;
	itemCount: number;
	lineTotal: string;
}

/** handleStartOfBookQuick: fee headings per category (NC). */
const FEE_LABELS: Record<string, string[]> = {
	LR: ['Excise Tax', 'Land Transfer', 'State Treasurer Amt', 'County Receipts'],
	NB: ['County Receipts'],
	ESCROWCREDIT: ['Escrow Credit'],
};

/** incrementFeeTypeTotalsQuick: which report-level fee total each FeeN of a category adds to. */
const FEE_TYPES: Record<string, string[]> = {
	LR: ['Excise Tax', 'Land Transfer', 'State Treasurer Amount', 'County Receipts'],
	NB: ['County Receipts'],
	ESCROWCREDIT: ['Escrow Credit'], // TODO(verify): legacy key for escrow credit fee totals
};

/** Legacy lblReportDate: one day, or "mm/dd/yyyy-mm/dd/yyyy". */
export function rangeLine({ from, to }: QuickSummaryParams): string {
	return from === to ? usDate(from) : `${usDate(from)}-${usDate(to)}`;
}

/** Running count, line total and Fee1..4 of a day or a book (legacy TotalTypes). */
class Totals {
	count = 0;
	lineTotal = 0n;
	fees = [0n, 0n, 0n, 0n];
	add(row: QuickSummaryRow) {
		this.count += row.ItemCount;
		this.lineTotal += toUnits(row.LineTotal);
		[row.Fee1, row.Fee2, row.Fee3, row.Fee4].forEach((fee, i) => (this.fees[i] += toUnits(fee)));
	}
	/** "Daily Totals" / "Category Totals" record. TODO(verify): legacy prints fee totals as raw addString sums, not currency. */
	line(label: string): QuickSummaryLine {
		const [fee1, fee2, fee3, fee4] = this.fees.map(formatCurrency);
		return { genericHeader: label, count: String(this.count), lineTotal: formatCurrency(this.lineTotal), fee1, fee2, fee3, fee4 };
	}
}

const money = (value: string | null) => (value == null ? undefined : formatCurrency(toUnits(value)));

export function buildQuickSummary(rows: QuickSummaryRow[], params: QuickSummaryParams, ctx: BuildContext, rollup: boolean): QuickSummaryData {
	const lines: QuickSummaryLine[] = [];
	const report = new Totals();
	const feeTypeTotals = new Map<string, bigint>();
	// `as`: these are reassigned inside the closures below, so TS must not narrow them to null here.
	let book = null as { name: string; category: string; totals: Totals } | null;
	let day = null as { rDay: string; totals: Totals } | null;

	const endOfDay = () => {
		if (rollup || !day) return;
		lines.push(day.totals.line('Daily Totals'), {});
		day = null;
	};
	const endOfBook = () => {
		if (!book) return;
		endOfDay();
		lines.push(book.totals.line('Category Totals'), {});
		// incrementFeeTypeTotalsQuick: book fee totals roll into the report's per-fee-type totals.
		(FEE_TYPES[book.category] ?? []).forEach((type, i) => feeTypeTotals.set(type, (feeTypeTotals.get(type) ?? 0n) + book!.totals.fees[i]));
	};

	for (const row of rows) {
		// If .Book <> udtMyData.Book: close the previous book (and day), open the new one with its fee headings.
		if (row.Book !== book?.name) {
			endOfBook();
			const [feeL1, feeL2, feeL3, feeL4] = FEE_LABELS[row.IndexCategory] ?? [];
			lines.push({ category: row.Book, feeL1, feeL2, feeL3, feeL4 });
			book = { name: row.Book, category: row.IndexCategory, totals: new Totals() };
		}
		// ElseIf Not IsRollup And o.RDate <> udtMyData.RDate: close the day. The date prints on its first line only.
		let showDate = false;
		if (!rollup && row.RDay !== day?.rDay) {
			endOfDay();
			day = { rDay: row.RDay ?? '', totals: new Totals() };
			showDate = true;
		}
		// handleCommonLineQuick
		lines.push({
			rDate: showDate && row.RDay ? usDate(row.RDay) : undefined,
			code: row.Code,
			name: row.Name ?? '',
			count: String(row.ItemCount),
			lineTotal: formatCurrency(toUnits(row.LineTotal)),
			fee1: money(row.Fee1),
			fee2: money(row.Fee2),
			fee3: money(row.Fee3),
			fee4: money(row.Fee4),
		});
		day?.totals.add(row);
		book!.totals.add(row);
		report.add(row);
	}

	if (rows.length) {
		endOfBook();
		// handleEndOfQuickReport. TODO(procedure): legacy adds m_PensionFundTotalDifference to the report line total.
		lines.push({}, { genericHeader: 'Report Totals', totals: String(report.count), lineTotal: formatCurrency(report.lineTotal) }, {}, {});
		for (const [type, total] of [...feeTypeTotals].sort(([a], [b]) => a.localeCompare(b))) {
			if (type !== 'Automation Fund' && type !== 'Pension Fund' && total > 0n) lines.push({ code: `${type} Total:`, totals: formatCurrency(total) });
		}
		// TODO(procedure): applyCashCheckVals() appends the Cash / Check / ACH / Card / Escrow Account / Overpayment
		// totals for the same filters (NXT: RcvReceiptPayments grouped by Discriminator); needs a second query.
	} else {
		lines.push({ category: 'No records found' });
	}

	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines,
		rollup,
		itemCount: report.count,
		lineTotal: formatCurrency(report.lineTotal),
	};
}

export function buildQuickSummaryData(rows: QuickSummaryRow[], params: QuickSummaryParams, ctx: BuildContext): QuickSummaryData {
	return buildQuickSummary(rows, params, ctx, false);
}
