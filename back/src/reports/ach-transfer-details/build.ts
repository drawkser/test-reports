/**
 * ACH Transfer Details Report: report logic. PURE: no I/O, no SQL, no PDF.
 * Also used by the by-vendor variant (../ach-transfer-summary), whose rows only come sorted by vendor first.
 *
 * Port of CLedgerACHReport.vb manipulateData() for RPT_ACH_TRANSFER_DETAILS / RPT_ACH_TRANSFER_SUMMARY
 * (the "JIRA 232 / 1972" branch): walks the item rows in query order; the first item of a receipt prints
 * the receipt columns (date too on the first line of a day) and every item prints its instrument
 * columns. After each day: the day total and one total per vendor; at the end: the report total and one
 * report total per vendor.
 *
 * Totals: each receipt's ACH amount is added once, however many items it has (legacy dctSeendReceipts).
 * That is the legacy behavior AND the correct amount, so it is kept as is (unlike the Daily ACH Report,
 * whose legacy branch re-added the amount per item; see ../receipt-ach/build.ts).
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { DateRangeParams } from '../shared/params';
import type { AchTransferItemRow } from './query';

/** Legacy lblTitle for RPT_ACH_TRANSFER_DETAILS (set in Generate; the catalog calls it "ACH Transfer Details Report"). */
export const DETAILS_PRINTED_TITLE = 'ACH Transfer Detail Report';

/** One printed item line. Every value is already formatted for display. */
export interface AchItemLine {
	/** "mm/dd/yyyy" */
	receiptDate: string;
	receiptNumber: string;
	vendor: string;
	/** The receipt's ACH total. */
	amount: string;
	payer: string;
	line1: string;
	instrType: string;
	book: string;
	page: string;
	/** Legacy RTime format "hh:mm AM". */
	time: string;
	/** First line of a day: the PDF prints the date (legacy `If dblDailyTotal = 0`). */
	firstOfDay: boolean;
	/** First item of a receipt: the PDF prints the receipt columns (legacy `strLastReceiptNumber <> .ReceiptNumber`). */
	firstOfReceipt: boolean;
}

/** "<vendor> Total:" line (legacy addPartnerDayTotals). */
export interface VendorTotalLine {
	vendor: string;
	/** "<vendor> Total:" */
	label: string;
	amount: string;
}

/** A run of lines of the same receipt day, then its "<day> Total:" line and the per-vendor lines. */
export interface AchTransferDay {
	/** "mm/dd/yyyy" */
	day: string;
	lines: AchItemLine[];
	total: string;
	vendorTotals: VendorTotalLine[];
}

export interface AchTransferData {
	header: ReportHeader;
	days: AchTransferDay[];
	receiptCount: number;
	itemCount: number;
	reportTotal: string;
	vendorReportTotals: VendorTotalLine[];
	/** No ACH payment at all in the range: legacy prints only "No ACH records found." (no totals). */
	noRecords: boolean;
}

/** Legacy lblRange: "mm/dd/yyyy to mm/dd/yyyy". */
export function rangeLine({ from, to }: DateRangeParams): string {
	return `${usDate(from)} to ${usDate(to)}`;
}

/** "2026-11-30 23:01:23" → "11:01 PM" (legacy RTime was saved with VB6 Format(Now, "hh:mm AMPM")). */
export function legacyTime(timestamp: string | null): string {
	if (!timestamp) return '';
	const hour = Number(timestamp.slice(11, 13));
	const hour12 = String(hour % 12 || 12).padStart(2, '0');
	return `${hour12}:${timestamp.slice(14, 16)} ${hour < 12 ? 'AM' : 'PM'}`;
}

/**
 * Splits rows into runs of the same ReceiptDay, in query order. Legacy closes a day whenever the date
 * changes (`strLastDate <> .RDate`), so in the by-vendor order the same date can form several runs.
 */
function groupByDay(rows: AchTransferItemRow[]): AchTransferItemRow[][] {
	const groups: AchTransferItemRow[][] = [];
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

export function buildAchTransferData(
	rows: AchTransferItemRow[],
	params: DateRangeParams,
	ctx: BuildContext,
	printedTitle: string = DETAILS_PRINTED_TITLE,
): AchTransferData {
	// Legacy `If CDbl(.ACH) > 0`: items of a receipt whose ACH total is $0.00 print nothing and add nothing.
	const achRows = rows.filter((row) => toUnits(row.AchAmount) > 0n);

	const vendors = vendorTotalsTracker();
	const countedReceipts = new Set<number>(); // legacy dctSeendReceipts (keyed by ReceiptNumber there; by Id here)
	let reportTotal = 0n; // legacy dblReportTotal

	const days = groupByDay(achRows).map((dayRows): AchTransferDay => {
		let dayTotal = 0n; // legacy dblDailyTotal (reset after each printed day total)
		let previousReceiptId: number | undefined; // legacy strLastReceiptNumber (a new day always starts a full line)
		const lines = dayRows.map((row, index): AchItemLine => {
			const units = toUnits(row.AchAmount);
			const vendor = row.VendorName ?? '';
			// Legacy `If Not dctSeendReceipts.exists(.ReceiptNumber)`: add the receipt's ACH amount once.
			if (!countedReceipts.has(row.ReceiptId)) {
				countedReceipts.add(row.ReceiptId);
				dayTotal += units;
				reportTotal += units;
				vendors.add(vendor, units);
			}
			const firstOfReceipt = row.ReceiptId !== previousReceiptId;
			previousReceiptId = row.ReceiptId;
			return {
				receiptDate: usDate(row.ReceiptDay),
				receiptNumber: row.ReceiptNumber ?? '',
				vendor,
				amount: formatCurrency(units),
				payer: row.Payer ?? '',
				line1: row.Line1 ?? '',
				instrType: row.InstrType ?? '',
				book: row.Book == null ? '' : String(row.Book),
				page: row.Page == null ? '' : String(row.Page),
				time: legacyTime(row.ItemCreatedAt),
				firstOfDay: index === 0,
				firstOfReceipt,
			};
		});
		// Legacy `If strLastDate <> .RDate And dblDailyTotal > 0`: every run starts with a receipt not yet
		// counted (each receipt's items are consecutive), so its total is positive and always printed.
		return { day: usDate(dayRows[0].ReceiptDay), lines, total: formatCurrency(dayTotal), vendorTotals: vendors.closeDay() };
	});

	return {
		header: { ...reportHeader(ctx, rangeLine(params)), title: printedTitle },
		days,
		receiptCount: countedReceipts.size,
		itemCount: achRows.filter((row) => row.ItemId !== null).length,
		reportTotal: formatCurrency(reportTotal),
		vendorReportTotals: vendors.reportLines(),
		noRecords: rows.length === 0, // legacy `dctVendors.Count() = 0`
	};
}
