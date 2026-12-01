/**
 * Daily Land Transfer Collections — port of the legacy CCS Workstation ledger report
 * (LegacyWorkstation CLedgerLandTransferCollReport.vb + ADRLedgerDailyLandTransferCollections) to NXT.
 *
 * Legacy → NXT mapping (see the "Land Records/Cashiering Mapping" sheet):
 *   rcvreceipt.ReceiptNumber / ReceiptDate        → RcvReceipts.ReceiptNumber / ReceiptDate
 *   rcvlandrecordsreceiptitem.DocNo / Book / Page → RcvReceiptItems.DocNo / Book / Page
 *   rcvlandrecordsreceiptitem.LandTransferFee     → RcvReceiptItems.LandTransferFee
 *   rcvlandrecordsreceiptitem.XferStamps          → RcvReceiptItems.XferStamps (shown as Excise Tax)
 *   inner join to rcvlandrecordsreceiptitem       → land-record items only; NXT treats an item with
 *                                                   Book and Page both NULL as a No Book item
 *   ri.isvoid = 0                                 → no equivalent: NXT receipt items have no void flag
 *   County header (m_CountyInfo)                  → Counties (first row, as NXT's CountyRepository.GetFirst)
 */
import type { RowDataPacket } from "mysql2/promise";
import { toCsv, type CsvValue } from "../csv";
import { formatCurrency, toUnits } from "../money";
import { assertRowLimit, DATE_RANGE_PARAMS, getCountyHeader, parseDateRange, ROW_LIMIT_SQL, usDate } from "./common";
import { renderDailyLandTransferCollectionsPdf, type DailyLandTransferPdfRow } from "./pdf/dailyLandTransferCollectionsPdf";
import type { AvailableReport } from "./types";

interface ItemRow extends RowDataPacket {
	ReceiptNumber: string;
	DocNo: string;
	Book: number | null;
	Page: number | null;
	LandTransferFee: string;
	ExciseTax: string;
}

// Dates are compared as plain calendar days (demo: no timezone conversion).
const ITEMS_SQL = `
	SELECT r.ReceiptNumber, ri.DocNo, ri.Book, ri.Page,
	       ri.LandTransferFee, ri.XferStamps AS ExciseTax
	FROM RcvReceipts r
	JOIN RcvReceiptItems ri ON ri.RcvReceiptId = r.Id
	WHERE NOT (ri.Book IS NULL AND ri.Page IS NULL)
	  AND r.ReceiptDate >= ?
	  AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
	ORDER BY r.ReceiptDate, r.ReceiptNumber, ri.Sequence, ri.Id
	${ROW_LIMIT_SQL}`;

const TITLE = "Daily Land Transfer Collections";

export const dailyLandTransferCollections: AvailableReport = {
	id: "daily-land-transfer-collections",
	title: TITLE,
	category: "Ledger",
	description: "Land transfer fees and excise tax collected on land-record receipt items in a receipt date range.",
	legacyName: "Daily Land Transfer Collections",
	status: "available",
	params: DATE_RANGE_PARAMS,
	formats: ["pdf", "csv"],
	parseParams: parseDateRange,

	async generate({ conn, now }, { from, to }) {
		const county = await getCountyHeader(conn);
		const [items] = await conn.query<ItemRow[]>(ITEMS_SQL, [from, to]);
		assertRowLimit(items);

		let ltfTotal = 0n;
		let exciseTotal = 0n;
		const rows: DailyLandTransferPdfRow[] = items.map((item) => {
			const ltf = toUnits(item.LandTransferFee);
			const excise = toUnits(item.ExciseTax);
			ltfTotal += ltf;
			exciseTotal += excise;
			return {
				docNo: item.DocNo ?? "",
				book: item.Book == null ? "" : String(item.Book),
				page: item.Page == null ? "" : String(item.Page),
				receiptNumber: item.ReceiptNumber ?? "",
				landTransferFee: formatCurrency(ltf),
				exciseTax: formatCurrency(excise),
			};
		});
		const totals = rows.length
			? { landTransferFee: formatCurrency(ltfTotal), exciseTax: formatCurrency(exciseTotal) }
			: null;
		const rangeLine = `${usDate(from)} - ${usDate(to)}`;

		const csvRows: CsvValue[][] = [
			[TITLE],
			[county.registerLine],
			[county.countyLine],
			[rangeLine],
			[],
			["Document Number", "Book", "Page", "Receipt Number", "Land Transfer Fee", "Excise Tax"],
			...rows.map((r) => [r.docNo, r.book, r.page, r.receiptNumber, r.landTransferFee, r.exciseTax]),
			...(totals
				? [[], ["", "", "", "Total", totals.landTransferFee, totals.exciseTax]]
				: [["No matching records."]]),
		];

		const pdf = await renderDailyLandTransferCollectionsPdf({
			title: TITLE,
			registerLine: county.registerLine,
			countyLine: county.countyLine,
			rangeLine,
			printedAt: now,
			rows,
			totals,
		});

		return {
			filename: `daily-land-transfer-collections_${from}_${to}`,
			csv: toCsv(csvRows),
			pdf,
			summary: {
				rows: rows.length,
				totals: [
					{ label: "Land Transfer Fee", value: formatCurrency(ltfTotal) },
					{ label: "Excise Tax", value: formatCurrency(exciseTotal) },
				],
			},
		};
	},
};
