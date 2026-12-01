/**
 * Daily ACH Report: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerACHReport.vb manipulateData() for RPT_RECEIPT_ACH (the `Else` branch, "JIRA 2740"):
 * walks the receipts in date order, prints each ACH receipt, and after each day prints the day total
 * and one total per vendor; at the end the report total and one report total per vendor.
 *
 * DECISION (differs from legacy on purpose): legacy walked one row per receipt ITEM and, for every
 * item, printed the receipt again and added the receipt's whole ACH amount to the day, vendor and
 * report totals, so a receipt with 3 items was listed 3 times and counted 3 times. Here each receipt is
 * printed once and counted once, so the totals equal the ACH money actually received. For receipts
 * with more than one item, totals are LOWER than the legacy report printed for the same dates (the
 * legacy figure was wrong). Single-item receipts print exactly as before.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { DateRangeParams } from '../shared/params';
import type { AchReceiptRow } from './query';

/** One printed ACH receipt. Every value is already formatted for display. */
export interface AchReceiptLine {
	/** "mm/dd/yyyy" */
	receiptDate: string;
	receiptNumber: string;
	vendor: string;
	amount: string;
	/** The PDF prints the date only on the first receipt of a day (legacy `If dblDailyTotal = 0`). */
	firstOfDay: boolean;
}

/** "<vendor> Total:" line (legacy addPartnerDayTotals). */
export interface VendorTotalLine {
	vendor: string;
	/** "<vendor> Total:" */
	label: string;
	amount: string;
}

/** The ACH receipts of one day, then its "<day> Total:" line and the per-vendor lines. */
export interface AchDay {
	/** "mm/dd/yyyy" */
	day: string;
	receipts: AchReceiptLine[];
	total: string;
	vendorTotals: VendorTotalLine[];
}

export interface DailyAchData {
	header: ReportHeader;
	days: AchDay[];
	receiptCount: number;
	reportTotal: string;
	vendorReportTotals: VendorTotalLine[];
	/** No ACH payment at all in the range: legacy prints only "No ACH records found." (no totals). */
	noRecords: boolean;
}

/** Legacy lblRange: "mm/dd/yyyy to mm/dd/yyyy". */
export function rangeLine({ from, to }: DateRangeParams): string {
	return `${usDate(from)} to ${usDate(to)}`;
}

/** Splits rows (already sorted by day) into runs of the same ReceiptDay. */
function groupByDay(rows: AchReceiptRow[]): AchReceiptRow[][] {
	const groups: AchReceiptRow[][] = [];
	for (const row of rows) {
		const current = groups.at(-1);
		if (current && current[0].ReceiptDay === row.ReceiptDay) current.push(row);
		else groups.push([row]);
	}
	return groups;
}

/**
 * Legacy dctVendorDailyTotals + dctVendorReportTotals (Scripting.Dictionary: keys kept in first-seen
 * order). addPartnerDayTotals prints EVERY vendor seen so far and then sets its day amount to 0 without
 * removing the key, so a vendor with nothing on a later day still prints "<vendor> Total: $0.00" there.
 */
function vendorTotalsTracker() {
	const day = new Map<string, bigint>();
	const report = new Map<string, bigint>();
	const lines = (totals: Map<string, bigint>): VendorTotalLine[] =>
		[...totals].map(([vendor, units]) => ({ vendor, label: `${vendor} Total:`, amount: formatCurrency(units) }));
	return {
		add(vendor: string, units: bigint) {
			day.set(vendor, (day.get(vendor) ?? 0n) + units);
			report.set(vendor, (report.get(vendor) ?? 0n) + units);
		},
		/** addPartnerDayTotals(dctVendorDailyTotals, newRS): print, then reset each to 0. */
		closeDay(): VendorTotalLine[] {
			const out = lines(day);
			for (const vendor of day.keys()) day.set(vendor, 0n);
			return out;
		},
		/** addPartnerDayTotals(dctVendorReportTotals, newRS) after "Report Total:". */
		reportLines: () => lines(report),
	};
}

export function buildDailyAchData(rows: AchReceiptRow[], params: DateRangeParams, ctx: BuildContext): DailyAchData {
	// Legacy `If CDbl(.ACH) > 0`: a receipt whose ACH amount is $0.00 prints nothing and adds nothing.
	const achRows = rows.filter((row) => toUnits(row.AchAmount) > 0n);

	const vendors = vendorTotalsTracker();
	let reportTotal = 0n; // legacy dblReportTotal

	const days = groupByDay(achRows).map((dayRows): AchDay => {
		let dayTotal = 0n; // legacy dblDailyTotal (reset after each printed day total)
		const receipts = dayRows.map((row, index): AchReceiptLine => {
			const units = toUnits(row.AchAmount);
			const vendor = row.VendorName ?? '';
			dayTotal += units;
			reportTotal += units;
			vendors.add(vendor, units);
			return {
				receiptDate: usDate(row.ReceiptDay),
				receiptNumber: row.ReceiptNumber ?? '',
				vendor,
				amount: formatCurrency(units),
				firstOfDay: index === 0,
			};
		});
		// Legacy `If strLastDate <> .RDate And dblDailyTotal > 0`: every day here has at least one
		// receipt with a positive amount, so its total is always printed.
		return { day: usDate(dayRows[0].ReceiptDay), receipts, total: formatCurrency(dayTotal), vendorTotals: vendors.closeDay() };
	});

	return {
		header: reportHeader(ctx, rangeLine(params)),
		days,
		receiptCount: achRows.length,
		reportTotal: formatCurrency(reportTotal),
		vendorReportTotals: vendors.reportLines(),
		noRecords: rows.length === 0, // legacy `dctVendors.Count() = 0`
	};
}
