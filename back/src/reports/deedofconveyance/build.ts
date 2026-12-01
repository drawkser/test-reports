/**
 * Deed Of Conveyance: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerDeedConveyanceReport.vb manipulateData(): per deed a document line (date, book, page,
 * doc no, description, valuation), then its grantor lines and grantee lines (surname / given1 / given2,
 * each with " /STATUS"), a divider between deeds, and "Valuation Total:" at the end.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { DateRangeParams } from '../shared/params';
import type { DeedPartyRow } from './query';

/** One party line: legacy Code / Grantor|Grantee / Given1 / Given2 columns. */
export interface DeedPartyLine {
	code: string;
	surname: string;
	given1: string;
	given2: string;
}

export interface DeedDocument {
	docNo: string;
	date: string;
	kind: string;
	book: string;
	page: string;
	description: string;
	valuation: string;
	grantors: DeedPartyLine[];
	grantees: DeedPartyLine[];
}

export interface DeedOfConveyanceData {
	header: ReportHeader;
	deeds: DeedDocument[];
	valuationTotal: string;
}

/** Legacy strReportRange: "mm/dd/yyyy-mm/dd/yyyy", or one date when From = To. */
export function rangeLine({ from, to }: DateRangeParams): string {
	return from === to ? usDate(from) : `${usDate(from)}-${usDate(to)}`;
}

/**
 * Legacy party columns: surname + " /" & IDX_4 (firm status), given1 + " /" & IDX_6, given2 + " /" & IDX_7.
 * NXT has one Status per party: it goes after the surname for a firm, after the given name for a person.
 * TODO(data, gap:party-annotations): NXT has no second given name or its status; Given2 stays blank.
 */
function partyLine(row: DeedPartyRow): DeedPartyLine {
	const status = row.PartyStatus ? ` /${row.PartyStatus}` : '';
	const firm = row.PartyCategory === 'F' || !row.PartyGiven;
	return {
		code: row.PartyCategory ?? '', // TODO(verify): legacy printed the index Code (e.g. "IF"); NXT LandRecords.Code is empty
		surname: (row.PartyName ?? '') + (firm ? status : ''),
		given1: row.PartyGiven ? row.PartyGiven + (firm ? '' : status) : '',
		given2: '',
	};
}

/** Groups the rows per deed (LandRecordId), keeping the query order. */
function groupByDeed(rows: DeedPartyRow[]): DeedPartyRow[][] {
	const groups = new Map<number, DeedPartyRow[]>();
	for (const row of rows) {
		const group = groups.get(row.LandRecordId);
		if (group) group.push(row);
		else groups.set(row.LandRecordId, [row]);
	}
	return [...groups.values()];
}

/** Legacy HandleRekeyRecordset de-duplicated parties; here: same type + same printed text = one line. */
function uniqueParties(rows: DeedPartyRow[], type: 'OR' | 'EE'): DeedPartyLine[] {
	const seen = new Map<string, DeedPartyLine>();
	for (const row of rows) {
		if (row.PartyType !== type) continue;
		const line = partyLine(row);
		seen.set(`${line.surname}::${line.given1}::${line.given2}`, line);
	}
	return [...seen.values()];
}

export function buildDeedOfConveyanceData(rows: DeedPartyRow[], params: DateRangeParams, ctx: BuildContext): DeedOfConveyanceData {
	let valuationTotal = 0n; // legacy dblValuationTotal
	const deeds = groupByDeed(rows).map((group): DeedDocument => {
		const first = group[0];
		// Legacy dctDocNoXValuation: the first valuation seen for the doc number; blank → "0.00".
		// TODO(verify): legacy keyed it by DocNo without its "-NN" suffix; a deed with several receipt items
		//   (several rows here) uses its first item's valuation.
		const valuation = toUnits(first.Valuation);
		valuationTotal += valuation;
		return {
			docNo: first.DocNo ?? '',
			date: usDate(first.RecordDay),
			kind: first.Kind ?? '',
			book: first.Book == null ? '' : String(first.Book),
			page: first.Page == null ? '' : String(first.Page),
			description: first.Description ?? '',
			valuation: formatCurrency(valuation),
			grantors: uniqueParties(group, 'OR'),
			grantees: uniqueParties(group, 'EE'),
		};
	});
	return { header: reportHeader(ctx, rangeLine(params)), deeds, valuationTotal: formatCurrency(valuationTotal) };
}
