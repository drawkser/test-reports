/**
 * Ledger Detail Report: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CWVDetailedLedgerReport.vb (class CLedgerWVDetailedReport) manipulateData() + handleEndOfDay /
 * printFeeTypeTotals / handleEndOfReport, and of CLedgerWVDetailedReportItem.LoadFromRS (the fee text of each item).
 * Per day: the date, then per receipt a section break, the receipt header line (receiver, payer, address, tenders),
 * one line per check / card payment, then its items (code, book/page, doc no, time, line total, fee text);
 * "Daily Fee Totals" per fee type, "Daily Line Total" with the tender totals; at the end "REPORT TOTALS".
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { DateRangeParams } from '../shared/params';
import type { ItemFees, LedgerDetailRow, PaymentRef } from './query';

/** The legacy recordset fields (DataFields of ADRLedgerDetailedReport). Every row sets only some of them. */
export const DETAIL_FIELDS = [
	'voidedItems', 'sectionBreak', 'receiptNumber', 'rDate', 'receiverName', 'from', 'line1', 'line2',
	'code', 'rTime', 'book', 'page', 'docNo', 'lineTotal', 'fees', 'lineTotals', 'boldLineTotal', 'feeCategoryTotal',
	'cash', 'check', 'ach', 'payAccount', 'escrowAccount', 'change', 'receiptTotal', 'checkAmount', 'payAccountAmount', 'checkNumber',
] as const;
export type DetailField = (typeof DETAIL_FIELDS)[number];
export type LedgerDetailLine = Partial<Record<DetailField, string>>;

export interface LedgerDetailData {
	header: ReportHeader;
	departmentLine: string;
	locationLine: string;
	lines: LedgerDetailLine[];
	itemCount: number;
	reportLineTotal: string;
}

type Filters = DateRangeParams & { department: string; location: string };

/** Legacy strReportRange: "mm/dd/yyyy-mm/dd/yyyy", or one date when From = To. */
export function rangeLine({ from, to }: DateRangeParams): string {
	return from === to ? usDate(from) : `${usDate(from)}-${usDate(to)}`;
}

const SECTION_BREAK = '_'.repeat(215);

/** One fee of the fee text: label printed on the line, fee-type name for the totals, NXT column. */
interface FeeDef {
	label: string;
	totalName: string;
	column: keyof ItemFees;
}

/**
 * CLedgerWVDetailedReportItem.LoadFromRS per receiving category. LR prints fees <> 0; the generic categories
 * (genericFee) print fees > 0. TODO(verify): "Excise Tax:" is the NC label ("Transfer Stamps:" elsewhere).
 * TODO(data, gap:state-fees): LRWV / LRKY / LROH / LRTN / OR categories have no NXT fee columns.
 * TODO(data, gap:vital-fees): VITALRECORDS / MARR* / WILLSWV / CERTREDWV / CANDFILINGWV / TLKY likewise.
 */
const CATEGORY_FEES: Record<string, { nonZero: boolean; fees: FeeDef[] }> = {
	LR: {
		nonZero: true,
		fees: [
			{ label: 'Record', totalName: 'Recording Fee', column: 'RecordingFee' },
			{ label: 'Special Fee', totalName: 'Special Fee', column: 'SpecialFee' },
			{ label: 'Floodplain Mapping Fee', totalName: 'Floodplain Mapping Fee', column: 'FloodplainMappingFee' },
			{ label: 'Excise Tax', totalName: 'Transfer Stamp', column: 'XferStamps' },
			{ label: 'Land Transfer Fee', totalName: 'Land Transfer Fee', column: 'LandTransferFee' },
			{ label: 'DCR Fee', totalName: 'DCR Fee', column: 'DcrFee' },
			{ label: 'Pension Fund', totalName: 'Pension Fund', column: 'PensionFund' },
			{ label: 'Automation Fund', totalName: 'Automation Fund', column: 'AutomationFund' },
			{ label: 'State General Fund', totalName: 'State General Fund', column: 'StateGeneralFund' },
			{ label: 'State Treasurer Amount', totalName: 'State Treasurer Amount', column: 'StateTreasurerAmount' },
			{ label: 'County Receipts', totalName: 'County Receipts', column: 'CountyReceipts' },
		],
	},
	// NC no-book (legacy: only when the item's LineTotal > 0).
	NB: {
		nonZero: false,
		fees: [
			{ label: 'Simple Fee', totalName: 'Simple Fee', column: 'RecordingFee' },
			{ label: 'Special Fee', totalName: 'Special Fee', column: 'SpecialFee' },
			{ label: 'Pension Fund', totalName: 'Pension Fund', column: 'PensionFund' },
			{ label: 'Automation Fund', totalName: 'Automation Fund', column: 'AutomationFund' },
			{ label: 'County Receipts', totalName: 'County Receipts', column: 'CountyReceipts' },
		],
	},
	ESCROWCREDIT: { nonZero: false, fees: [{ label: 'Escrow Credit', totalName: 'Escrow Credit', column: 'LineTotal' }] },
};
CATEGORY_FEES.DTLCERT = CATEGORY_FEES.NB;

/** The item's fee text ("Record:$26.00, Pension Fund:$0.39, ...") and its amounts per fee type. */
function itemFees(row: LedgerDetailRow): { text: string; amounts: [string, bigint][] } {
	const category = CATEGORY_FEES[row.IndexCategory ?? ''];
	if (!category || (row.IndexCategory !== 'LR' && toUnits(row.LineTotal) <= 0n)) return { text: '', amounts: [] };
	const parts: string[] = [];
	const amounts: [string, bigint][] = [];
	for (const f of category.fees) {
		const units = toUnits(row[f.column]);
		if (category.nonZero ? units === 0n : units <= 0n) continue;
		parts.push(`${f.label}:${formatCurrency(units)}`);
		amounts.push([f.totalName, units]);
	}
	return { text: parts.join(', '), amounts };
}

/** Legacy modHelper.SmartLineBreaks(text, 105): split at spaces into lines of at most 105 characters. */
function smartLineBreaks(text: string, max = 105): string[] {
	const lines: string[] = [];
	let rest = text;
	while (rest.length > max) {
		const cut = rest.lastIndexOf(' ', max);
		const at = cut > 0 ? cut : max;
		lines.push(rest.slice(0, at));
		rest = rest.slice(at).trimStart();
	}
	lines.push(rest);
	return lines;
}

/** Legacy TotalTypes, in exact units. */
interface Totals {
	void: bigint;
	line: bigint;
	cash: bigint;
	check: bigint;
	ach: bigint;
	card: bigint;
	escrow: bigint;
	change: bigint;
	receipt: bigint;
}
const zero = (): Totals => ({ void: 0n, line: 0n, cash: 0n, check: 0n, ach: 0n, card: 0n, escrow: 0n, change: 0n, receipt: 0n });
const add = (a: Totals, b: Totals): Totals =>
	Object.fromEntries(Object.keys(a).map((k) => [k, a[k as keyof Totals] + b[k as keyof Totals]])) as unknown as Totals;

/** The tender columns of a header or totals line. TODO(data, gap:refunds): Orange's Refund column is not ported. */
const tenders = (t: Totals): LedgerDetailLine => ({
	cash: formatCurrency(t.cash),
	check: formatCurrency(t.check),
	ach: formatCurrency(t.ach),
	payAccount: formatCurrency(t.card),
	escrowAccount: formatCurrency(t.escrow),
	change: formatCurrency(t.change),
	receiptTotal: formatCurrency(t.receipt),
});

const payments = (refs: (PaymentRef | null)[] | null): PaymentRef[] => (refs ?? []).filter((p): p is PaymentRef => p !== null);
const byName = ([a]: [string, bigint], [b]: [string, bigint]) => (a < b ? -1 : a > b ? 1 : 0);
const filterLine = (label: string, id: string) => (id ? `Selected ${label}: ${id}` : ''); // TODO(params): name, not id

export function buildLedgerDetailData(rows: LedgerDetailRow[], params: Filters, ctx: BuildContext): LedgerDetailData {
	const lines: LedgerDetailLine[] = [];
	const dayFees = new Map<string, bigint>(); // legacy dctMasterFeeItems "date~type" keys of the current day
	const reportFees = new Map<string, bigint>(); // legacy dctMasterFeeItems "type" keys
	let daily = zero();
	let report = zero();
	let prevDay = '';
	let prevReceipt = '';
	let voidSection = false;

	// printFeeTypeTotals: the day's fee types (sorted), moved into the report totals.
	const printDayFees = () => {
		lines.push({ lineTotals: '' }, { lineTotals: 'Daily Fee Totals' });
		for (const [type, units] of [...dayFees].sort(byName)) {
			lines.push({ feeCategoryTotal: `${type} Total:`, lineTotal: formatCurrency(units) });
			reportFees.set(type, (reportFees.get(type) ?? 0n) + units);
		}
		dayFees.clear();
	};
	const endOfDay = () => {
		lines.push({ lineTotals: '' });
		if (voidSection) lines.push({ lineTotals: '' }, { lineTotals: 'Daily Voided Line Total:', boldLineTotal: formatCurrency(daily.void) });
		lines.push({ lineTotals: 'Daily Line Total', boldLineTotal: formatCurrency(daily.line), ...tenders(daily) });
		report = add(report, daily);
		daily = zero();
	};

	for (const row of rows) {
		if (row.ReceiptDay !== prevDay) {
			if (prevDay) {
				if (!voidSection) printDayFees();
				endOfDay();
				voidSection = false;
				lines.push({ voidedItems: '' }, { voidedItems: '' });
			}
			lines.push({ voidedItems: usDate(row.ReceiptDay) });
			prevDay = row.ReceiptDay;
		}
		// TODO(data, gap:item-void): never true in NXT; kept so the section works once items can be voided.
		if (Number(row.IsVoid) && !voidSection) {
			voidSection = true;
			prevReceipt = '';
			printDayFees();
			lines.push({ voidedItems: '' }, { voidedItems: 'VOIDED ITEMS' });
		}
		if (row.ReceiptNumber !== prevReceipt) {
			lines.push({ sectionBreak: SECTION_BREAK });
			prevReceipt = row.ReceiptNumber;
			const receiptHeader: LedgerDetailLine = {
				receiptNumber: row.ReceiptNumber,
				rDate: usDate(row.ReceiptDay),
				receiverName: row.ReceiverName ?? '',
				from: row.Payer ?? '',
				line1: row.Line1 ?? '',
				line2: row.Line2 ?? '',
			};
			if (voidSection) lines.push(receiptHeader);
			else {
				const t: Totals = {
					...zero(),
					cash: toUnits(row.CashAmount),
					check: toUnits(row.CheckAmount),
					ach: toUnits(row.AchAmount),
					card: toUnits(row.CardAmount),
					escrow: toUnits(row.EscrowAmount),
					change: toUnits(row.ChangeDue),
					receipt: toUnits(row.ReceiptTotal),
				};
				daily = add(daily, t);
				lines.push({ ...receiptHeader, ...tenders(t) });
				for (const c of payments(row.Checks)) lines.push({ checkAmount: formatCurrency(toUnits(c.amount)), checkNumber: `#${c.number ?? ''}` });
				for (const c of payments(row.Cards)) lines.push({ payAccountAmount: formatCurrency(toUnits(c.amount)), checkNumber: `#${c.number ?? ''}` });
			}
		}
		const fees = itemFees(row);
		const lineTotal = toUnits(row.LineTotal);
		smartLineBreaks(fees.text).forEach((text, i) => {
			lines.push(
				i === 0
					? {
						code: row.Code ?? '',
						book: row.Book == null ? '' : String(row.Book),
						page: row.Page == null ? '' : String(row.Page),
						// TODO(layout): legacy splits long doc numbers over two lines (DocNoSize > 12 / DocNoSizeSplit2).
						docNo: row.DocNo ?? '',
						rTime: row.ItemTime ?? '',
						// TODO(verify): legacy printed the raw LineTotal (e.g. "26.00"), not currency.
						lineTotal: formatCurrency(lineTotal),
						fees: text,
					}
					: { fees: text },
			);
		});
		if (voidSection) daily.void += lineTotal;
		else {
			daily.line += lineTotal;
			for (const [type, units] of fees.amounts) dayFees.set(type, (dayFees.get(type) ?? 0n) + units);
		}
	}

	if (rows.length) {
		if (!voidSection) printDayFees();
		endOfDay();
		// handleEndOfReport
		lines.push({ lineTotals: '' }, { lineTotals: '' }, { voidedItems: 'REPORT TOTALS' }, { lineTotals: '' });
		lines.push({ lineTotals: 'Report Voided Line Total:', boldLineTotal: formatCurrency(report.void) }, { lineTotals: '' });
		lines.push({ lineTotals: 'Report Line Total', boldLineTotal: formatCurrency(report.line), ...tenders(report) });
		for (const [type, units] of [...reportFees].sort(byName)) {
			lines.push({ feeCategoryTotal: `${type} Total:`, lineTotal: formatCurrency(units) });
		}
	} else lines.push({ line1: 'No Items Found' });

	return {
		header: reportHeader(ctx, rangeLine(params)),
		departmentLine: filterLine('Department', params.department),
		locationLine: filterLine('Location', params.location),
		lines,
		itemCount: rows.length,
		reportLineTotal: formatCurrency(report.line),
	};
}
