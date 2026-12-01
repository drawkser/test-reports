/**
 * Hunting And Fishing Report: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CHFSummaryReport.vb manipulateData(): a "Licenses" block (one line per license code + "Licenses Total"),
 * a "Stamps" block (stamp codes "X~n" merged into "X" + "Stamps Total"), then "Report Total".
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { DateRangeParams } from '../shared/params';
import type { HuntFishRow } from './query';

export interface HuntFishLine {
	/** Legacy ItemLabel: "<name> - <code>". */
	label: string;
	fees: string;
	count: string;
}

export interface HuntFishBlock {
	lines: HuntFishLine[];
	totalFees: string;
	totalCount: string;
}

export interface HuntFishData {
	header: ReportHeader;
	licenses: HuntFishBlock;
	stamps: HuntFishBlock;
	reportTotal: string;
}

/** Legacy strReportRange: "mm/dd/yyyy-mm/dd/yyyy", or one date when From = To. */
export function rangeLine({ from, to }: DateRangeParams): string {
	return from === to ? usDate(from) : `${usDate(from)}-${usDate(to)}`;
}

interface Sale {
	name: string;
	code: string;
	fees: bigint;
	count: number;
}

/**
 * Legacy stamp loop: a stamp line absorbs the following rows whose code is "<this code>~<anything>"
 * (variants of the same stamp), keeping the first row's name and code.
 */
function mergeStampVariants(stamps: Sale[]): Sale[] {
	const merged: Sale[] = [];
	for (const s of stamps) {
		const last = merged.at(-1);
		const base = s.code.includes('~') ? s.code.slice(0, s.code.indexOf('~')) : undefined;
		if (last && base === last.code) {
			last.fees += s.fees;
			last.count += s.count;
		} else merged.push({ ...s });
	}
	return merged;
}

function toBlock(sales: Sale[]): { block: HuntFishBlock; fees: bigint } {
	let fees = 0n;
	let count = 0;
	const lines = sales.map((s) => {
		fees += s.fees;
		count += s.count;
		return { label: `${s.name} - ${s.code}`, fees: formatCurrency(s.fees), count: String(s.count) };
	});
	return { block: { lines, totalFees: formatCurrency(fees), totalCount: String(count) }, fees };
}

export function buildHuntFishData(rows: HuntFishRow[], params: DateRangeParams, ctx: BuildContext): HuntFishData {
	const sales = (kind: HuntFishRow['LineKind']): Sale[] =>
		rows.filter((r) => r.LineKind === kind).map((r) => ({ name: r.Name ?? '', code: r.Code, fees: toUnits(r.Fees), count: Number(r.SaleCount) }));
	const licenses = toBlock(sales('License'));
	const stamps = toBlock(mergeStampVariants(sales('Stamp')));
	return {
		header: reportHeader(ctx, rangeLine(params)),
		licenses: licenses.block,
		stamps: stamps.block,
		reportTotal: formatCurrency(licenses.fees + stamps.fees),
	};
}
