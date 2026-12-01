/**
 * DRAFT. Ledger - Fee Distribution: rows → printed lines. PURE: no I/O, no SQL, no PDF.
 * Legacy CCSExecuteReport prints the procedure rows as they come (label + value), so this is a pass-through.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { DateRangeParams } from '../shared/params';
import type { FeeDistributionRow } from './query';

export interface FeeDistributionLine {
	label: string;
	value: string;
}

export interface FeeDistributionData {
	header: ReportHeader;
	lines: FeeDistributionLine[];
}

/** lblRange. TODO(layout): the report container fills it; wording and separator not confirmed. */
export function rangeLine({ from, to }: DateRangeParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

export function buildFeeDistributionData(rows: FeeDistributionRow[], params: DateRangeParams, ctx: BuildContext): FeeDistributionData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		// TODO(procedure): format Values as currency here if the procedure returns raw DECIMALs.
		lines: rows.map((row) => ({ label: row.Labels ?? '', value: row.Values ?? '' })),
	};
}
