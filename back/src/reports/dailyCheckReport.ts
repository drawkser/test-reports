/**
 * Daily Check Report (RPT_RECEIPT_CHECKS), ported from CLedgerChecksReport and ADRLedgerChecks.
 * Legacy RcvReceipt fields map to RcvReceipts. RcvReceiptChecks maps to the
 * CheckPayment subtype of RcvReceiptPayments (same CheckNumber and Amount).
 * Supports By Date only. Omits transaction-ID mode and station, receiver,
 * department and location filters. The legacy date path has no void predicate.
 */
import type { RowDataPacket } from "mysql2/promise";
import { toCsv, type CsvValue } from "../csv";
import { formatCurrency, toUnits } from "../money";
import { assertRowLimit, DATE_RANGE_PARAMS, getCountyHeader, parseDateRange, ROW_LIMIT_SQL, usDate } from "./common";
import { renderDailyCheckReportPdf, type DailyCheckPdfRow } from "./pdf/dailyCheckReportPdf";
import type { AvailableReport } from "./types";

interface PaymentRow extends RowDataPacket {
	ReceiptId: number;
	ReceiptDay: string;
	ReceiptNumber: string;
	Payer: string;
	Line1: string;
	Line2: string;
	PaymentId: number | null;
	CheckNumber: string | null;
	Amount: string | null;
}

// A receipt without checks still counts as a matching receipt in the legacy report.
const PAYMENTS_SQL = `
	SELECT r.Id AS ReceiptId, DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay,
	       r.ReceiptNumber, r.\`From\` AS Payer, r.Line1, r.Line2,
	       p.Id AS PaymentId, p.CheckNumber, p.Amount
	FROM RcvReceipts r
	LEFT JOIN RcvReceiptPayments p ON p.RcvReceiptId = r.Id AND p.Discriminator = 'CheckPayment'
	WHERE r.ReceiptDate >= ?
	  AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
	ORDER BY ReceiptDay, r.ReceiptNumber, r.Id, p.Id
	${ROW_LIMIT_SQL}`;

const TITLE = "Daily Check Report";

export const dailyCheckReport: AvailableReport = {
	id: "daily-check-report",
	title: TITLE,
	category: "Payments",
	description: "Checks received in a receipt date range, with payer information, daily totals and a report total.",
	legacyName: TITLE,
	status: "available",
	params: DATE_RANGE_PARAMS,
	formats: ["pdf", "csv"],
	parseParams: parseDateRange,

	async generate({ conn, now }, { from, to }) {
		const county = await getCountyHeader(conn);
		const [payments] = await conn.query<PaymentRow[]>(PAYMENTS_SQL, [from, to]);
		assertRowLimit(payments);
		const rangeLine = `${usDate(from)} to ${usDate(to)}`;
		const csvRows: CsvValue[][] = [
			[TITLE],
			[county.registerLine],
			[county.countyLine],
			[rangeLine],
			[],
			["Receipt Date", "Receipt Number", "From", "Line 1", "Line 2", "Check Number", "Amount"],
		];
		const pdfRows: DailyCheckPdfRow[] = [];
		let checkCount = 0;
		let reportTotal = 0n;
		let dailyTotal = 0n;
		let lastCheckDay = "";
		let lastCheckReceiptId: number | undefined;

		function addDailyTotal() {
			// CLedgerChecksReport prints and resets the running daily total only when positive.
			if (dailyTotal <= 0n) return;
			const label = `${usDate(lastCheckDay)} Total:`;
			const amount = formatCurrency(dailyTotal);
			pdfRows.push({}, { dailyTotalLabel: label, dailyTotalAmount: amount }, {});
			csvRows.push([], ["", "", "", "", "", label, amount], []);
			dailyTotal = 0n;
		}

		for (const payment of payments) {
			if (lastCheckDay && lastCheckDay !== payment.ReceiptDay) addDailyTotal();
			if (payment.PaymentId === null) continue;

			const units = toUnits(payment.Amount);
			const receipt = {
				receiptNumber: payment.ReceiptNumber ?? "",
				payer: payment.Payer ?? "",
				line1: payment.Line1 ?? "",
				line2: payment.Line2 ?? "",
			};
			const checkNumber = payment.CheckNumber ?? "";
			const amount = formatCurrency(units);
			const firstCheck = lastCheckReceiptId !== payment.ReceiptId;
			pdfRows.push({ ...(firstCheck ? receipt : {}), checkNumber, amount });
			csvRows.push([usDate(payment.ReceiptDay), receipt.receiptNumber, receipt.payer,
				receipt.line1, receipt.line2, checkNumber, amount]);
			checkCount++;
			dailyTotal += units;
			reportTotal += units;
			lastCheckDay = payment.ReceiptDay;
			lastCheckReceiptId = payment.ReceiptId;
		}

		const total = formatCurrency(reportTotal);
		if (payments.length) {
			addDailyTotal();
			pdfRows.push({}, { reportTotalLabel: "Report Total:", reportTotalAmount: total });
			csvRows.push([], ["Report Total:", "", "", "", "", "", total]);
		} else {
			pdfRows.push({ payer: "No records found." });
			csvRows.push(["", "", "No records found."]);
		}

		const pdf = await renderDailyCheckReportPdf({
			title: TITLE,
			registerLine: county.registerLine,
			countyLine: county.countyLine,
			rangeLine,
			printedAt: now,
			rows: pdfRows,
		});

		return {
			filename: `daily-check-report_${from}_${to}`,
			csv: toCsv(csvRows),
			pdf,
			summary: { rows: checkCount, totals: [{ label: "Check Total", value: total }] },
		};
	},
};
