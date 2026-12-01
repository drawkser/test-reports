/**
 * Daily Receipts - Station / Personnel Ledger: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerDailyReceiptsReport.vb getStationRS(): receipts grouped by workstation (station report)
 * or by receiver (personnel report), a "<group> Total:" line after each group and "Combined Totals:" at the end.
 * daily-personnel-receipts reuses this file with mode 'personnel'.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { DateRangeParams } from '../shared/params';
import type { DailyReceiptRow } from './query';

export type DailyReceiptsMode = 'station' | 'personnel';

/** One receipt line. Every value is display-ready. */
export interface DailyReceiptLine {
	entryTime: string;
	receiptNumber: string;
	customer: string;
	checkCount: string;
	checkAmount: string;
	cashAmount: string;
	achAmount: string;
	cardAmount: string;
	escrowAmount: string;
}

/** A total line: per group ("Workstation-5 Total: ") or the report's "Combined Totals: ". */
export interface DailyReceiptTotals {
	label: string;
	checkCount: string;
	checkAmount: string;
	cashAmount: string;
	achAmount: string;
	cardAmount: string;
	escrowAmount: string;
}

export interface DailyReceiptGroup {
	/** "Workstation-<station id>" or the receiver name (legacy Workstation column). */
	name: string;
	lines: DailyReceiptLine[];
	total: DailyReceiptTotals;
}

export interface DailyReceiptsData {
	header: ReportHeader;
	/** Legacy lblDepartment / lblLocation: "Selected Department: <name>" or ''. */
	departmentLine: string;
	locationLine: string;
	groups: DailyReceiptGroup[];
	combined: DailyReceiptTotals;
	receiptCount: number;
}

type Filters = DateRangeParams & { department: string; location: string };

/** Legacy lblRange: one day prints "mm/dd/yyyy", a range "mm/dd/yyyy - mm/dd/yyyy". */
export function rangeLine({ from, to }: DateRangeParams): string {
	return from === to ? usDate(from) : `${usDate(from)} - ${usDate(to)}`;
}

/**
 * Legacy "Selected Department: <DepartmentName>" when a department was chosen.
 * TODO(params): print the department/location name (NXT has DepartmentId/LocationId only; find the lookup table).
 */
function filterLine(label: string, id: string): string {
	return id ? `Selected ${label}: ${id}` : '';
}

/** Legacy LoadFromRS: Workstation = "Workstation-" & StationID; Personnel = ReceiverName ("wp" for web receipts). */
function groupName(row: DailyReceiptRow, mode: DailyReceiptsMode): string {
	if (mode === 'station') return `Workstation-${row.StationId === 'wp' ? '0' : row.StationId}`;
	return row.StationId === 'wp' ? 'wp' : (row.ReceiverName ?? '');
}

/**
 * Legacy cash column: If CheckAmount > ReceiptTotal Then ReceiptTotal - CheckAmount + RefundDue
 * Else CashAmount - Change. TODO(verify): Refund is always 0 in NXT (gap:refunds).
 */
function cashUnits(row: DailyReceiptRow): bigint {
	const check = toUnits(row.CheckAmount);
	const total = toUnits(row.ReceiptTotal);
	return check > total ? total - check + toUnits(row.Refund) : toUnits(row.CashAmount) - toUnits(row.ChangeDue);
}

/** Running sums for one total line (legacy lng/dbl...Total variables), in exact units. */
interface Sums {
	checkCount: number;
	check: bigint;
	cash: bigint;
	ach: bigint;
	card: bigint;
	escrow: bigint;
}

const emptySums = (): Sums => ({ checkCount: 0, check: 0n, cash: 0n, ach: 0n, card: 0n, escrow: 0n });

function addSums(a: Sums, b: Sums): Sums {
	return {
		checkCount: a.checkCount + b.checkCount,
		check: a.check + b.check,
		cash: a.cash + b.cash,
		ach: a.ach + b.ach,
		card: a.card + b.card,
		escrow: a.escrow + b.escrow,
	};
}

function toTotals(label: string, s: Sums): DailyReceiptTotals {
	return {
		label,
		checkCount: String(s.checkCount),
		checkAmount: formatCurrency(s.check),
		cashAmount: formatCurrency(s.cash),
		achAmount: formatCurrency(s.ach),
		cardAmount: formatCurrency(s.card),
		escrowAmount: formatCurrency(s.escrow),
	};
}

export function buildDailyReceiptsData(
	rows: DailyReceiptRow[],
	params: Filters,
	ctx: BuildContext,
	mode: DailyReceiptsMode = 'station',
): DailyReceiptsData {
	const groups: DailyReceiptGroup[] = [];
	let combined = emptySums();
	let current: { name: string; lines: DailyReceiptLine[]; sums: Sums } | undefined;

	const closeGroup = () => {
		if (!current) return;
		groups.push({ name: current.name, lines: current.lines, total: toTotals(`${current.name} Total: `, current.sums) });
		combined = addSums(combined, current.sums);
	};

	for (const row of rows) {
		const name = groupName(row, mode);
		// Legacy: blnSum = Item.Workstation <> strLastWorkstation And strLastWorkstation <> "".
		if (current?.name !== name) {
			closeGroup();
			current = { name, lines: [], sums: emptySums() };
		}
		const s: Sums = {
			checkCount: Number(row.CheckCount),
			check: toUnits(row.CheckAmount),
			cash: cashUnits(row),
			ach: toUnits(row.AchAmount),
			card: toUnits(row.CardAmount),
			escrow: toUnits(row.EscrowAmount),
		};
		current.sums = addSums(current.sums, s);
		// Legacy: one day prints the time only; a range prints "MM/dd/yyyy time".
		const entryTime = params.from === params.to ? row.ReceiptTime : `${usDate(row.ReceiptDay)} ${row.ReceiptTime}`;
		current.lines.push({
			entryTime,
			receiptNumber: row.ReceiptNumber ?? '',
			customer: row.Customer ?? '',
			checkCount: String(s.checkCount),
			checkAmount: formatCurrency(s.check),
			cashAmount: formatCurrency(s.cash),
			achAmount: formatCurrency(s.ach),
			cardAmount: formatCurrency(s.card),
			escrowAmount: formatCurrency(s.escrow),
		});
	}
	closeGroup();

	return {
		header: reportHeader(ctx, rangeLine(params)),
		departmentLine: filterLine('Department', params.department),
		locationLine: filterLine('Location', params.location),
		groups,
		combined: toTotals('Combined Totals: ', combined),
		receiptCount: rows.length,
	};
}
