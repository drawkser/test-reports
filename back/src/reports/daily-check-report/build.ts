/**
 * Daily Check Report: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerChecksReport.vb manipulateData(), which walks the receipts in date order and
 * prints each check, a total after each day, and a report total at the end.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { DateRangeParams } from '../shared/params';
import type { ReceiptCheckRow } from './query';

/** One printed check. Every value is already formatted for display. */
export interface CheckLine {
	/** "mm/dd/yyyy" (CSV only; the PDF groups by day instead). */
	receiptDate: string;
	receiptNumber: string;
	payer: string;
	line1: string;
	line2: string;
	checkNumber: string;
	amount: string;
	/** The PDF prints the receipt columns only on a receipt's first check (legacy lngCount = 1). */
	firstCheckOfReceipt: boolean;
}

/** The checks of one receipt day, followed by that day's total line. */
export interface CheckDay {
	/** "mm/dd/yyyy" */
	day: string;
	checks: CheckLine[];
	/**
	 * The "<day> Total:" amount, or null when the legacy report skips it: it prints (and resets) the
	 * running daily total only when it is positive, so a zero/negative day carries into the next one.
	 */
	total: string | null;
}

export interface DailyCheckData {
	header: ReportHeader;
	days: CheckDay[];
	checkCount: number;
	reportTotal: string;
	/** No receipt matched at all: the legacy report prints "No records found." instead of a report total. */
	noRecords: boolean;
}

/** Legacy lblDateRange: "mm/dd/yyyy to mm/dd/yyyy". */
export function rangeLine({ from, to }: DateRangeParams): string {
	return `${usDate(from)} to ${usDate(to)}`;
}

/** Splits rows (already sorted by day) into runs of the same ReceiptDay. */
function groupByDay(rows: ReceiptCheckRow[]): ReceiptCheckRow[][] {
	const groups: ReceiptCheckRow[][] = [];
	for (const row of rows) {
		const current = groups.at(-1);
		if (current && current[0].ReceiptDay === row.ReceiptDay) current.push(row);
		else groups.push([row]);
	}
	return groups;
}

export function buildDailyCheckData(rows: ReceiptCheckRow[], params: DateRangeParams, ctx: BuildContext): DailyCheckData {
	// Legacy: `If .Checks.Count() > 0` — a receipt without checks prints nothing (but still counts for noRecords).
	const checkRows = rows.filter((row) => row.PaymentId !== null);

	let reportTotal = 0n; // legacy dblReportTotal
	let runningDayTotal = 0n; // legacy dblDailyTotal: only reset when it gets printed
	let previousReceiptId: number | undefined;

	const days = groupByDay(checkRows).map((dayRows): CheckDay => {
		const checks = dayRows.map((row): CheckLine => {
			const units = toUnits(row.Amount);
			runningDayTotal += units;
			reportTotal += units;
			const firstCheckOfReceipt = row.ReceiptId !== previousReceiptId;
			previousReceiptId = row.ReceiptId;
			return {
				receiptDate: usDate(row.ReceiptDay),
				receiptNumber: row.ReceiptNumber ?? '',
				payer: row.Payer ?? '',
				line1: row.Line1 ?? '',
				line2: row.Line2 ?? '',
				checkNumber: row.CheckNumber ?? '',
				amount: formatCurrency(units),
				firstCheckOfReceipt,
			};
		});

		// Legacy: `If strLastDate <> .ReceiptDate And dblDailyTotal > 0` → print the total and reset it.
		const total = runningDayTotal > 0n ? formatCurrency(runningDayTotal) : null;
		if (total !== null) runningDayTotal = 0n;
		return { day: usDate(dayRows[0].ReceiptDay), checks, total };
	});

	return {
		header: reportHeader(ctx, rangeLine(params)),
		days,
		checkCount: checkRows.length,
		reportTotal: formatCurrency(reportTotal),
		noRecords: rows.length === 0, // legacy `col.Count() = 0`
	};
}
