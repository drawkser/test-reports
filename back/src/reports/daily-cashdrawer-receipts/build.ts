/**
 * DRAFT. Daily Receipts - Cash Drawer: rows → per-drawer receipt lines and totals. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerDailyReceiptsReport.vb getStationRS() (drrCashDrawer) + MergeCashDrawerData().
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { CashDrawerParams, CashDrawerRow } from './query';

/** Amount columns, in layout order. */
const AMOUNTS = ['check', 'cash', 'ach', 'payAccount', 'escrow'] as const;
type Amounts = Record<(typeof AMOUNTS)[number], string>;

export interface CashDrawerLine extends Amounts {
	entryTime: string;
	receiptNumber: string;
	customerName: string;
	checkCount: string;
}

export interface CashDrawerTotals extends Amounts {
	label: string;
	checkCount: string;
}

export interface CashDrawerGroup {
	drawer: string;
	lines: CashDrawerLine[];
	/** "<drawer> Total: " line. */
	total: CashDrawerTotals;
}

export interface CashDrawerData {
	header: ReportHeader;
	groups: CashDrawerGroup[];
	/** "Combined Totals: " line. */
	combined: CashDrawerTotals;
	receiptCount: number;
}

/** Legacy lblRange. TODO(layout): confirm wording (the From day only). */
export const rangeLine = ({ date }: CashDrawerParams) => usDate(date);

/**
 * Legacy cash amount: if CheckAmount > ReceiptTotal then ReceiptTotal - CheckAmount + RefundDue,
 * else CashTendered - Change.
 * TODO(data, gap:refunds): RefundDue is always 0 in NXT.
 */
function cashAmount(row: CashDrawerRow): bigint {
	const check = toUnits(row.CheckAmount);
	const total = toUnits(row.ReceiptTotal);
	const refundDue = 0n;
	return check > total ? total - check + refundDue : toUnits(row.CashTendered) - toUnits(row.ChangeDue);
}

function amountsOf(row: CashDrawerRow): Record<keyof Amounts, bigint> {
	return {
		check: toUnits(row.CheckAmount),
		cash: cashAmount(row),
		ach: toUnits(row.AchAmount),
		payAccount: toUnits(row.PayAccountAmount),
		escrow: toUnits(row.EscrowAmount),
	};
}

/** Running totals of one drawer or of the whole report. */
function totalsLine(label: string, checkCount: number, sums: Record<keyof Amounts, bigint>): CashDrawerTotals {
	const formatted = Object.fromEntries(AMOUNTS.map((k) => [k, formatCurrency(sums[k])])) as Amounts;
	return { label, checkCount: String(checkCount), ...formatted };
}

const zero = (): Record<keyof Amounts, bigint> => ({ check: 0n, cash: 0n, ach: 0n, payAccount: 0n, escrow: 0n });

export function buildCashDrawerData(rows: CashDrawerRow[], params: CashDrawerParams, ctx: BuildContext): CashDrawerData {
	// TODO(data, gap:cash-drawers): legacy loops over the configured drawers (one getItems per drawer); NXT has
	// no assignments, so each station is treated as its own drawer, in first-seen order.
	const byDrawer = new Map<string, CashDrawerRow[]>();
	for (const row of rows) {
		const drawer = `Station ${row.Station}`;
		byDrawer.set(drawer, [...(byDrawer.get(drawer) ?? []), row]);
	}

	const combined = zero();
	let combinedChecks = 0;
	const groups: CashDrawerGroup[] = [...byDrawer].map(([drawer, receipts]) => {
		const sums = zero();
		let checks = 0;
		const lines = receipts.map((row) => {
			const amounts = amountsOf(row);
			for (const k of AMOUNTS) sums[k] += amounts[k];
			checks += row.CheckCount;
			return {
				entryTime: row.EntryTime,
				receiptNumber: row.ReceiptNumber,
				customerName: row.CustomerName ?? '',
				checkCount: String(row.CheckCount),
				...(Object.fromEntries(AMOUNTS.map((k) => [k, formatCurrency(amounts[k])])) as Amounts),
			};
		});
		// MergeCashDrawerData: every drawer total adds into the combined totals.
		for (const k of AMOUNTS) combined[k] += sums[k];
		combinedChecks += checks;
		return { drawer, lines, total: totalsLine(`${drawer} Total: `, checks, sums) };
	});

	return {
		header: reportHeader(ctx, rangeLine(params)),
		groups,
		combined: totalsLine('Combined Totals: ', combinedChecks, combined),
		receiptCount: rows.length,
	};
}
