/**
 * Grantee Report (KY grantee book): report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerGranteeReportItem.LoadFromRS (one item's printed values), CDalLedger.LoadLedgerGranteeReportItems
 * (first row per Book/Page/Kind) and CLedgerPikeKyGranteeReport.vb manipulateData() (book header, book totals,
 * date totals and report totals, interleaved exactly as legacy prints them).
 * grantee-pike-booktype-filter reuses this file with pikeMortgageGrantor = true.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { toUnits } from '../shared/money';
import type { DateRangeParams } from '../shared/params';
import type { GranteeItemRow } from './query';

/** The six money columns of an item and of every total line. */
const MONEY = ['tax', 'clerkFee', 'postage', 'stateFee', 'housing', 'archive'] as const;
type MoneyField = (typeof MONEY)[number];
type Money<T> = Record<MoneyField, T>;

export interface GranteeItemLine extends Money<string> {
	kind: 'item';
	grantee: string;
	/** Legacy ShortGrantor: in the recordset but no control prints it (CSV only). */
	shortGrantor: string;
	instrument: string;
	book: string;
	/** "first-last" page range. */
	pages: string;
	pageCount: string;
	date: string;
	/** "P" paid by cash/check, "O" other. */
	pd: string;
}

/** Every printed row of the legacy recordset, in order. */
export type GranteeLine =
	| GranteeItemLine
	| { kind: 'bookHeader'; text: string }
	| ({ kind: 'total'; label: string } & Money<string>)
	| { kind: 'blank' };

export interface GranteeData {
	header: ReportHeader;
	lines: GranteeLine[];
	itemCount: number;
	reportTotals: Money<string>;
}

/** Legacy strReportRange: "mm/dd/yyyy-mm/dd/yyyy", or one date when From = To. */
export function rangeLine({ from, to }: DateRangeParams): string {
	return from === to ? usDate(from) : `${usDate(from)}-${usDate(to)}`;
}

/** Legacy VB6.Format(x, "0.00"): two decimals, no thousands separator, "-" for negatives. */
function fixed2(units: bigint): string {
	const cents = (units < 0n ? -units + 50n : units + 50n) / 100n;
	return `${units < 0n ? '-' : ''}${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
}

/** Item amounts in exact units. A NULL KY fee (gap:state-fees) counts as 0 but prints blank. */
function itemMoney(row: GranteeItemRow): Money<bigint> {
	return {
		tax: toUnits(row.Tax),
		clerkFee: toUnits(row.ClerkFee),
		postage: toUnits(row.Postage),
		stateFee: toUnits(row.StateFee),
		housing: toUnits(row.HousingFund),
		archive: toUnits(row.ArchiveFee),
	};
}

const zero = (): Money<bigint> => ({ tax: 0n, clerkFee: 0n, postage: 0n, stateFee: 0n, housing: 0n, archive: 0n });
const add = (a: Money<bigint>, b: Money<bigint>): Money<bigint> =>
	Object.fromEntries(MONEY.map((k) => [k, a[k] + b[k]])) as Money<bigint>;
const formatMoney = (m: Money<bigint>): Money<string> => Object.fromEntries(MONEY.map((k) => [k, fixed2(m[k])])) as Money<string>;
const totalLine = (label: string, m: Money<bigint>): GranteeLine => ({ kind: 'total', label, ...formatMoney(m) });

/** Legacy LoadFromRS: grantee "NAME, GIVEN" for an individual ("& GIVEN2" has no NXT equivalent). */
function granteeText(row: GranteeItemRow, pikeMortgageGrantor: boolean): string {
	let text = row.GranteeName ?? '';
	if (row.GranteeCategory === 'I' && row.GranteeGiven) text += `, ${row.GranteeGiven}`;
	// Pike variant (RPT_GRANTEE_PIKE_BOOKTYPE_FILTER): mortgages show "     (<short grantor>)" after the grantee.
	if (pikeMortgageGrantor && row.InstrType === 'MORTGAGE') text += `     (${row.GrantorName ?? ''})`;
	return text;
}

function itemLine(row: GranteeItemRow, pikeMortgageGrantor: boolean): GranteeItemLine {
	const page = row.Page == null ? '' : String(row.Page);
	// Legacy: If IsNumeric(Page) Then Page & "-" & (Page + NoPages - 1) Else Page.
	const pages = row.Page == null ? '' : `${page}-${row.Page + (row.PageCount ?? 0) - 1}`;
	const fee = (v: string | null) => (v == null ? '' : fixed2(toUnits(v)));
	return {
		kind: 'item',
		grantee: granteeText(row, pikeMortgageGrantor),
		shortGrantor: row.GrantorName ?? '',
		instrument: row.InstrType ?? '',
		tax: fixed2(toUnits(row.Tax)),
		book: row.Book == null ? '' : String(row.Book),
		pages,
		pageCount: row.PageCount == null ? '' : String(row.PageCount),
		date: usDate(row.RecordedDay),
		clerkFee: fee(row.ClerkFee),
		pd: Number(row.PaidCashOrCheck) ? 'P' : 'O',
		postage: fee(row.Postage),
		stateFee: fee(row.StateFee),
		housing: fee(row.HousingFund),
		archive: fee(row.ArchiveFee),
	};
}

/** Legacy LoadLedgerGranteeReportItems: skip a row with the same Book, Page and Kind as the previous one. */
function firstPerBookPageKind(rows: GranteeItemRow[]): GranteeItemRow[] {
	return rows.filter((r, i) => i === 0 || r.Book !== rows[i - 1].Book || r.Page !== rows[i - 1].Page || r.Kind !== rows[i - 1].Kind);
}

export function buildGranteeData(rows: GranteeItemRow[], params: DateRangeParams, ctx: BuildContext, pikeMortgageGrantor = false): GranteeData {
	const items = firstPerBookPageKind(rows);
	const lines: GranteeLine[] = [];
	let book = zero(); // legacy dbl...B
	let day = zero(); // legacy dbl...D
	let report = zero(); // legacy dbl...R
	let lastBook = '';
	let lastDay = '';

	for (const row of items) {
		// Book changed: print the previous book's totals.
		if (lastBook !== '' && lastBook !== row.BookName) {
			lines.push(totalLine(`${lastBook} TOTALS`, book));
			book = zero();
		}
		// Day changed: blank line + the previous day's totals.
		if (lastDay && lastDay !== row.RecordedDay) {
			lines.push({ kind: 'blank' }, totalLine(`${usDate(lastDay)} TOTALS`, day));
			report = add(report, day);
			day = zero();
		}
		if (lastBook !== row.BookName) {
			if (lastBook !== '') lines.push({ kind: 'blank' });
			lines.push({ kind: 'bookHeader', text: `**   ${row.BookName}   **` });
		}
		lines.push(itemLine(row, pikeMortgageGrantor));
		const money = itemMoney(row);
		book = add(book, money);
		day = add(day, money);
		lastDay = row.RecordedDay;
		lastBook = row.BookName;
	}
	// Legacy prints the closing totals even when there are no items (no "No records" line).
	lines.push(totalLine(`${lastBook} TOTALS`, book), { kind: 'blank' });
	lines.push(totalLine(`   ${lastDay ? usDate(lastDay) : ''} TOTALS`, day));
	report = add(report, day);
	lines.push({ kind: 'blank' }, { kind: 'blank' }, totalLine('   Report Totals', report));

	return { header: reportHeader(ctx, rangeLine(params)), lines, itemCount: items.length, reportTotals: formatMoney(report) };
}
