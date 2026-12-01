/**
 * Assessor Activity: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display and adds a totals line. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { AssessorActivityParams, AssessorActivityRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type AssessorActivityLine = {
	recordDate: string;
	docNo: string;
	book: string;
	page: string;
	kind: string;
	grantor: string;
	grantee: string;
	parcel: string;
	map: string;
	district: string;
	consideration: string;
	xferStamps: string;
};

export interface AssessorActivityData {
	header: ReportHeader;
	lines: AssessorActivityLine[];
	/** Totals line, or null when there are no lines. */
	totals: AssessorActivityLine | null;
}

/** Line under the title. TODO(layout): the generic engine's wording is inside CCSControls.dll (binary). */
export function rangeLine({ from, to }: AssessorActivityParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: AssessorActivityRow): AssessorActivityLine {
	return {
		recordDate: row.RecordDate ? usDate(row.RecordDate) : '',
		docNo: row.DocNo ?? '',
		book: row.Book == null ? '' : String(row.Book),
		page: row.Page == null ? '' : String(row.Page),
		kind: row.Kind ?? '',
		grantor: row.Grantor ?? '',
		grantee: row.Grantee ?? '',
		parcel: row.Parcel ?? '',
		map: row.Map ?? '',
		district: row.District ?? '',
		consideration: row.Consideration == null ? '' : formatCurrency(toUnits(row.Consideration)),
		xferStamps: row.XferStamps == null ? '' : formatCurrency(toUnits(row.XferStamps)),
	};
}

/** Report totals, as a line (same keys). TODO(verify): the catalog's group/subtotal flags say which columns the legacy engine totalled. */
function totalsLine(rows: AssessorActivityRow[]): AssessorActivityLine {
	let consideration = 0n;
	let xferStamps = 0n;
	for (const row of rows) {
		consideration += toUnits(row.Consideration);
		xferStamps += toUnits(row.XferStamps);
	}
	return {
		recordDate: 'Total:',
		docNo: '',
		book: '',
		page: '',
		kind: '',
		grantor: '',
		grantee: '',
		parcel: '',
		map: '',
		district: '',
		consideration: formatCurrency(consideration),
		xferStamps: formatCurrency(xferStamps),
	};
}

export function buildAssessorActivityData(rows: AssessorActivityRow[], params: AssessorActivityParams, ctx: BuildContext): AssessorActivityData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		totals: rows.length ? totalsLine(rows) : null,
	};
}
