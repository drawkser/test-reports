/**
 * Ledger Summary Report: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerReportSummary.vb (class CLedgerSummaryReport) Generate() → manipulateData(), which walks the
 * (book, day, code) groups and prints: a category heading with the fee column labels (handleStartOfBook), one line
 * per code (handleCommonLine, date only on a day's first line), "Daily Totals" (handleEndOfDay), "Category Totals"
 * (handleEndOfBook), then "Report Totals", one "<fee type> Total:" line per fee type and the payment totals
 * (handleEndOfReport + applyCashCheckVals). ledger-summary-rollup reuses this file with rollup = true
 * (no days: no date column and no Daily Totals).
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { DateRangeParams } from '../shared/params';
import type { FeeColumn, LedgerSummaryRow } from './query';

/** One fee column of a category: its heading (FeeL<n>), its name in the fee-type totals, and the NXT sum. */
interface FeeDef {
	heading: string;
	totalName: string;
	column: FeeColumn;
}

const fee = (heading: string, totalName: string, column: FeeColumn): FeeDef => ({ heading, totalName, column });

/** NC no-book (legacy rcvnobookreceiptitem): handleStartOfBook / incrementFeeTypeTotals, State = "NC". */
const NO_BOOK_FEES = [
	fee('Fee', 'Simple Fee', 'RecordingFee'),
	fee('Special', 'Special Fee', 'SpecialFee'),
	fee('Pension Fund', 'Pension Fund', 'PensionFund'),
	fee('Automation Fund', 'Automation Fund', 'AutomationFund'),
	fee('County Receipts', 'County Receipts', 'CountyReceipts'),
];

/**
 * Fee columns per DocTypes.IndexCategory (legacy Fee1..Fee14 / FeeL1..FeeL14). Only the categories NXT has data for.
 * TODO(data, gap:state-fees): LRWV, LRKY/LRKY-NK, LROH, LRTN and OR fee columns (WV/KY/OH/TN counties).
 * TODO(data, gap:vital-fees): VITALRECORDS, MARRNC, MARRKY, MARRWV, WILLSWV, CERTREDWV, CANDFILINGWV.
 * TODO(data, gap:hunt-fish-licenses): HF / HFKY.
 * TODO(verify): NO_BOOK_FEES is the NC layout; SC prints only "Fee", other states "Fee" and "Special".
 */
const CATEGORY_FEES: Record<string, FeeDef[]> = {
	LR: [
		fee('Recording', 'Recording', 'RecordingFee'),
		fee('Special', 'Special Fee', 'SpecialFee'),
		fee('Floodplain Mapping', 'Floodplain Mapping Fee', 'FloodplainMappingFee'),
		fee('Excise Tax', 'Excise Tax', 'XferStamps'),
		fee('Land Transfer', 'Land Transfer', 'LandTransferFee'),
		fee('Dept Cultural Res', 'Dept Cultural Resources', 'DcrFee'),
		fee('Pension Fund', 'Pension Fund', 'PensionFund'),
		fee('Automation Fund', 'Automation Fund', 'AutomationFund'),
		fee('State General Fund', 'State General Fund', 'StateGeneralFund'),
		fee('State Treasurer Amt', 'State Treasurer Amount', 'StateTreasurerAmount'),
		fee('County Receipts', 'County Receipts', 'CountyReceipts'),
	],
	NB: NO_BOOK_FEES,
	DTLCERT: NO_BOOK_FEES,
	ESCROWCREDIT: [fee('Escrow Credit', 'Escrow Credit', 'LineTotal')],
};

/** Fee columns of a row's category. TODO(data): unknown categories (legacy: "PLEASE NOTE" message) print none. */
const feeDefs = (row: LedgerSummaryRow): FeeDef[] => CATEGORY_FEES[row.IndexCategory ?? ''] ?? [];

/** A totals line: "Daily Totals" / "Category Totals" (label in GenericHeader). */
export interface SummaryTotals {
	label: string;
	count: string;
	lineTotal: string;
	fees: string[];
}

/** Every printed row of the legacy recordset, in order. */
export type SummaryLine =
	| { kind: 'category'; book: string; feeLabels: string[] }
	| { kind: 'item'; date: string; code: string; name: string; count: string; lineTotal: string; fees: string[] }
	| ({ kind: 'totals' } & SummaryTotals)
	| { kind: 'reportTotals'; count: string; lineTotal: string }
	/** "<name> Total:" in the Code column, amount in the Totals column (fee types and payment totals). */
	| { kind: 'grandTotal'; label: string; amount: string }
	| { kind: 'blank' };

export interface LedgerSummaryData {
	header: ReportHeader;
	rollup: boolean;
	/** Legacy lblDepartment / lblLocation, '' when not filtered. */
	departmentLine: string;
	locationLine: string;
	lines: SummaryLine[];
	/** No item at all: legacy prints only "No records found" (Category column). */
	noRecords: boolean;
	itemCount: number;
	reportLineTotal: string;
}

type Filters = DateRangeParams & { department?: string; location?: string };

/** Legacy strReportRange: "mm/dd/yyyy-mm/dd/yyyy", or one date when From = To. */
export function rangeLine({ from, to }: DateRangeParams): string {
	return from === to ? usDate(from) : `${usDate(from)}-${usDate(to)}`;
}

/** Running sums for a totals line (legacy TotalTypes), in exact units. */
interface Sums {
	count: number;
	lineTotal: bigint;
	fees: bigint[];
}
const emptySums = (): Sums => ({ count: 0, lineTotal: 0n, fees: [] });

function addTo(s: Sums, count: number, lineTotal: bigint, fees: bigint[]): void {
	s.count += count;
	s.lineTotal += lineTotal;
	fees.forEach((f, i) => (s.fees[i] = (s.fees[i] ?? 0n) + f));
}

const totalsLine = (label: string, s: Sums): SummaryLine => ({
	kind: 'totals',
	label,
	count: String(s.count),
	lineTotal: formatCurrency(s.lineTotal),
	fees: s.fees.map(formatCurrency),
});

/**
 * Legacy applyCashCheckVals(): tender totals over the receipts. Overpayment = checks + card + ACH above the
 * receipt total; it is added to cash (the change was given in cash) and printed negative.
 * TODO(verify): legacy prints "DSS Total:" only for Randolph (ACH from payers containing "DSS") and
 *   "Refund Total:" only for Orange (TODO(data, gap:refunds)); neither county-specific line is ported.
 */
function paymentTotals(receipts: LedgerSummaryRow[]): SummaryLine[] {
	let cash = 0n, check = 0n, ach = 0n, card = 0n, escrow = 0n, over = 0n;
	for (const r of receipts) {
		const [c, k, a, p, e] = [r.CashAmount, r.CheckAmount, r.AchAmount, r.CardAmount, r.EscrowAmount].map(toUnits);
		const change = toUnits(r.ChangeDue);
		const total = toUnits(r.ReceiptTotal);
		check += k;
		ach += a;
		card += p;
		escrow += e;
		const receiptOver = k + p + a > total ? k + p + a - total : 0n;
		over += receiptOver;
		if (e > 0n) {
			escrow -= change;
			cash += c + receiptOver;
		} else if (c > 0n) cash += c + receiptOver - change;
	}
	const line = (label: string, units: bigint): SummaryLine => ({ kind: 'grandTotal', label, amount: formatCurrency(units) });
	return [
		{ kind: 'blank' },
		{ kind: 'blank' },
		line('Cash Total:', cash),
		line('Check Total:', check),
		line('ACH Total:', ach),
		line('Card Total:', card),
		line('Escrow Account Total:', escrow),
		line('Overpayment Total:', -over),
	];
}

const filterLine = (label: string, id = '') => (id ? `Selected ${label}: ${id}` : ''); // TODO(params): print the name, not the id

export function buildLedgerSummaryData(rows: LedgerSummaryRow[], params: Filters, ctx: BuildContext, rollup = false): LedgerSummaryData {
	const items = rows.filter((r) => r.RowKind === 'item');
	const receipts = rows.filter((r) => r.RowKind === 'receipt');
	const lines: SummaryLine[] = [];
	const feeTypeTotals = new Map<string, bigint>(); // legacy m_FeeTypeTotals
	let day = emptySums();
	let book = emptySums();
	const report = emptySums();
	let currentBook = '';
	let currentDay = '';
	// Legacy strIndexCat: the category of the book's LAST item names the fee-type totals at the end of the book.
	let lastItemFees: FeeDef[] = [];
	let showDate = false;

	const endOfDay = () => {
		lines.push(totalsLine('Daily Totals', day), { kind: 'blank' });
		day = emptySums();
	};
	// handleEndOfBook + incrementFeeTypeTotals: the book's fee sums go into the per-fee-type totals.
	const endOfBook = () => {
		lines.push(totalsLine('Category Totals', book), { kind: 'blank' });
		lastItemFees.forEach((f, i) => feeTypeTotals.set(f.totalName, (feeTypeTotals.get(f.totalName) ?? 0n) + (book.fees[i] ?? 0n)));
		day = emptySums();
		book = emptySums();
	};

	for (const row of items) {
		const bookName = row.BookName ?? '';
		const rowDay = row.ReceiptDay ?? '';
		if (bookName !== currentBook) {
			if (currentBook !== '') {
				if (!rollup) endOfDay();
				endOfBook();
			}
			currentBook = bookName;
			// The heading shows the fee labels of the book's FIRST item category (legacy handleStartOfBook).
			lines.push({ kind: 'category', book: bookName, feeLabels: feeDefs(row).map((f) => f.heading) });
			currentDay = rowDay;
			showDate = !rollup;
		} else if (!rollup && rowDay !== currentDay) {
			if (currentDay !== '') endOfDay();
			currentDay = rowDay;
			showDate = true;
		}
		// handleCommonLine: each item prints its own category's fees (legacy Fee1..Fee14 of its item table).
		// TODO(verify): a book mixing categories (NXT "NO BOOK" holds NB and ESCROWCREDIT codes) prints columns that
		//   don't match the heading, as legacy did; confirm how the legacy books were split.
		lastItemFees = feeDefs(row);
		const count = Number(row.ItemCount ?? 0);
		const lineTotal = toUnits(row.LineTotal);
		const fees = lastItemFees.map((f) => toUnits(row[f.column]));
		addTo(day, count, lineTotal, fees);
		addTo(book, count, lineTotal, fees);
		addTo(report, count, lineTotal, fees);
		lines.push({
			kind: 'item',
			date: showDate ? usDate(rowDay) : '',
			code: row.Code ?? '',
			name: row.InstrType ?? '',
			count: String(count),
			lineTotal: formatCurrency(lineTotal),
			fees: fees.map(formatCurrency),
		});
		showDate = false;
	}

	if (items.length) {
		if (!rollup) endOfDay();
		endOfBook();
		// handleEndOfReport: report totals, fee-type totals sorted by name (only those > 0), payment totals.
		lines.push({ kind: 'blank' }, { kind: 'reportTotals', count: String(report.count), lineTotal: formatCurrency(report.lineTotal) });
		lines.push({ kind: 'blank' }, { kind: 'blank' });
		for (const [name, units] of [...feeTypeTotals].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
			if (units > 0n) lines.push({ kind: 'grandTotal', label: `${name} Total:`, amount: formatCurrency(units) });
		}
		lines.push(...paymentTotals(receipts));
	}

	return {
		header: reportHeader(ctx, rangeLine(params)),
		rollup,
		departmentLine: filterLine('Department', params.department),
		locationLine: filterLine('Location', params.location),
		lines,
		noRecords: items.length === 0,
		itemCount: report.count,
		reportLineTotal: formatCurrency(report.lineTotal),
	};
}
