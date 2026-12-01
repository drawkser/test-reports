/**
 * Ledger - Land Instrument Details: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerLandInstrumentDetailsReport.vb Generate(): one line per instrument with an Amount,
 * party names with their status, the amount as currency, and a "Total:" line.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { DateRangeParams } from '../shared/params';
import type { LandInstrumentRow } from './query';

export interface LandInstrumentLine {
	docNo: string;
	grantor: string;
	grantee: string;
	date: string;
	book: string;
	page: string;
	kind: string;
	description: string;
	amount: string;
}

export interface LandInstrumentData {
	header: ReportHeader;
	lines: LandInstrumentLine[];
	total: string;
}

/** Legacy lblCriteria: "mm/dd/yyyy - mm/dd/yyyy". */
export function rangeLine({ from, to }: DateRangeParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/**
 * Legacy party text: a firm (Code letter "F") prints `NAME \FIRMSTATUS`; a person prints
 * `NAME, GIVEN1 \GIVEN1STATUS`. Legacy also cut a 17-character sort prefix (Mid(Grantor, 18)); NXT names have none.
 */
function partyText(name: string | null, given: string | null, category: string | null, status: string | null): string {
	let text = name ?? '';
	if (category !== 'F' && given) text += `, ${given}`;
	if (status) text += ` \\${status}`;
	return text;
}

/**
 * Amount is free text in NXT. Legacy summed it with CDbl (which accepts "$" and ","), so those are stripped.
 * TODO(verify): non-numeric amounts (e.g. "N") made legacy fail; here they print as typed and count as 0.
 */
function amountUnits(amount: string): bigint | null {
	const clean = amount.replace(/[$,\s]/g, '');
	return /^-?\d+(\.\d+)?$/.test(clean) ? toUnits(clean) : null;
}

export function buildLandInstrumentData(rows: LandInstrumentRow[], params: DateRangeParams, ctx: BuildContext): LandInstrumentData {
	let total = 0n; // legacy dblTotal
	const lines = rows.map((row): LandInstrumentLine => {
		const units = amountUnits(row.Amount);
		total += units ?? 0n;
		return {
			docNo: row.DocNo ?? '',
			grantor: partyText(row.GrantorName, row.GrantorGiven, row.GrantorCategory, row.GrantorStatus),
			grantee: partyText(row.GranteeName, row.GranteeGiven, row.GranteeCategory, row.GranteeStatus),
			date: usDate(row.RecordDay),
			book: row.Book == null ? '' : String(row.Book),
			page: row.Page == null ? '' : String(row.Page),
			kind: row.Kind ?? '',
			description: row.Description ?? '',
			amount: units === null ? row.Amount : formatCurrency(units),
		};
	});
	return { header: reportHeader(ctx, rangeLine(params)), lines, total: formatCurrency(total) };
}
