/**
 * Transfer Report: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CDalLedger.getTransferItemsForTable() (one item per Book:Page with de-duplicated grantor and grantee
 * names) and CLedgerTransferReport.vb Generate() (prints each item as 3 data lines + party lines + a divider).
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { DateRangeParams } from '../shared/params';
import type { TransferPartyRow } from './query';

export interface TransferItem {
	date: string;
	district: string;
	map: string;
	parcel: string;
	book: string;
	page: string;
	characterOfInterestConveyed: string;
	originalQuantity: string;
	partConveyed: string;
	exceptionsAndReservations: string;
	originalRemarks: string;
	grantors: string[];
	grantees: string[];
}

export interface TransferData {
	header: ReportHeader;
	/** Legacy lblTitle: "Transfer List - <CountyName> <State>". */
	title: string;
	items: TransferItem[];
}

/** Legacy strReportRange: "mm/dd/yyyy-mm/dd/yyyy", or one date when From = To. */
export function rangeLine({ from, to }: DateRangeParams): string {
	return from === to ? usDate(from) : `${usDate(from)}-${usDate(to)}`;
}

/**
 * Legacy party text: `NAME, GIVEN1 \STATUS1 & GIVEN2 \STATUS2` for a person, `NAME \FIRMSTATUS` for a firm.
 * TODO(data, gap:party-annotations): NXT has one Given and one Status per party (no second given name).
 */
function partyText(row: TransferPartyRow): string {
	const status = row.PartyStatus ? ` \\${row.PartyStatus}` : '';
	return row.PartyGiven ? `${row.PartyName ?? ''}, ${row.PartyGiven}${status}` : `${row.PartyName ?? ''}${status}`;
}

/** Legacy: a new item starts on every new "Book:Page" (rows are ordered by date, doc no). */
function groupByBookPage(rows: TransferPartyRow[]): TransferPartyRow[][] {
	const groups: TransferPartyRow[][] = [];
	let key: string | undefined;
	for (const row of rows) {
		const rowKey = `${row.Book}:${row.Page}`;
		if (rowKey !== key) groups.push([]);
		key = rowKey;
		groups[groups.length - 1].push(row);
	}
	return groups;
}

/** Legacy dctGrantors / dctGrantees: each distinct name once, in first-seen order. */
function uniqueNames(rows: TransferPartyRow[], type: 'OR' | 'EE'): string[] {
	return [...new Set(rows.filter((r) => r.PartyType === type).map(partyText))];
}

export function buildTransferData(rows: TransferPartyRow[], params: DateRangeParams, ctx: BuildContext): TransferData {
	const items = groupByBookPage(rows).map((group): TransferItem => {
		const r = group[0];
		return {
			date: usDate(r.RecordDay),
			district: r.District ?? '',
			map: r.Map ?? '',
			parcel: r.Parcel ?? '',
			book: r.Book == null ? '' : String(r.Book),
			page: r.Page == null ? '' : String(r.Page),
			characterOfInterestConveyed: r.CharacterOfInterestConveyed ?? '',
			originalQuantity: r.OriginalQuantity ?? '',
			partConveyed: r.PartConveyed ?? '',
			exceptionsAndReservations: r.ExceptionsAndReservations ?? '',
			originalRemarks: r.OriginalRemarks ?? '',
			grantors: uniqueNames(group, 'OR'),
			grantees: uniqueNames(group, 'EE'),
		};
	});
	return {
		header: reportHeader(ctx, rangeLine(params)),
		// TODO(layout): legacy joins CountyName and State with a space; countyLine joins them with ", ".
		title: `Transfer List - ${ctx.county.countyLine}`,
		items,
	};
}
