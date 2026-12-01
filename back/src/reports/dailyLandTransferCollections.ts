/**
 * Daily Land Transfer Collections — port of the legacy CCS Workstation ledger report
 * (LegacyWorkstation CLedgerLandTransferCollReport.vb) to the NXT database.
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
import type { Connection, RowDataPacket } from "mysql2/promise";
import { toCsv, type CsvValue } from "../csv";
import { formatCurrency, toUnits } from "../money";

export const REPORT_ID = "daily-land-transfer-collections";
export const REPORT_TITLE = "Daily Land Transfer Collections";

export type Params = { from: string; to: string }; // YYYY-MM-DD, inclusive

interface ItemRow extends RowDataPacket {
	ReceiptNumber: string;
	DocNo: string;
	Book: number | null;
	Page: number | null;
	LandTransferFee: string;
	ExciseTax: string;
}

interface CountyRow extends RowDataPacket {
	Name: string | null;
	State: string | null;
	ClerkName: string | null;
	ClerkTitle: string | null;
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
	ORDER BY r.ReceiptDate, r.ReceiptNumber, ri.Sequence, ri.Id`;

const COUNTY_SQL = "SELECT Name, State, ClerkName, ClerkTitle FROM Counties ORDER BY Id LIMIT 1";

export function parseParams(body: unknown): Params | string {
	const { from, to } = (body ?? {}) as Record<string, unknown>;
	const isDate = (v: unknown): v is string =>
		typeof v === "string" &&
		/^\d{4}-\d{2}-\d{2}$/.test(v) &&
		new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);
	if (!isDate(from) || !isDate(to)) return "`from` and `to` must be dates in YYYY-MM-DD format";
	if (from > to) return "`from` must be on or before `to`";
	return { from, to };
}

const usDate = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}`;
const joinParts = (...parts: (string | null)[]) => parts.filter((p) => p && p.trim()).join(", ");

export async function generate(conn: Connection, { from, to }: Params) {
	const [[county]] = await conn.query<CountyRow[]>(COUNTY_SQL);
	const [items] = await conn.query<ItemRow[]>(ITEMS_SQL, [from, to]);

	let landTransferFeeTotal = 0n;
	let exciseTaxTotal = 0n;

	const rows: CsvValue[][] = [
		[REPORT_TITLE],
		[joinParts(county?.ClerkName ?? null, county?.ClerkTitle ?? null)],
		[joinParts(county?.Name ?? null, county?.State ?? null)],
		[`${usDate(from)} - ${usDate(to)}`],
		[],
		["Doc No", "Book", "Page", "Receipt #", "Land Transfer Fee", "Excise Tax"],
	];

	for (const item of items) {
		const ltf = toUnits(item.LandTransferFee);
		const excise = toUnits(item.ExciseTax);
		landTransferFeeTotal += ltf;
		exciseTaxTotal += excise;
		rows.push([item.DocNo, item.Book, item.Page, item.ReceiptNumber, formatCurrency(ltf), formatCurrency(excise)]);
	}

	if (items.length === 0) {
		rows.push(["No matching records."]);
	} else {
		rows.push([]);
		rows.push(["", "", "", "Total", formatCurrency(landTransferFeeTotal), formatCurrency(exciseTaxTotal)]);
	}

	return {
		csv: toCsv(rows),
		filename: `${REPORT_ID}_${from}_${to}.csv`,
		summary: {
			rows: items.length,
			land_transfer_fee_total: formatCurrency(landTransferFeeTotal),
			excise_tax_total: formatCurrency(exciseTaxTotal),
		},
	};
}
