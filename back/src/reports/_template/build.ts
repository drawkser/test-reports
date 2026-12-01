/**
 * TEMPLATE. Report logic: rows → printed lines, groups and totals. PURE: no I/O, no SQL, no PDF.
 * TODO: name the legacy routine this ports, e.g. "Port of CLedgerXxxReport.vb manipulateData()".
 * Keep the legacy order of operations, and quote the legacy condition above each step it mirrors.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { TemplateParams, TemplateRow } from './query';

/** One printed line. Every value is a display-ready string (renderers never format). */
export interface TemplateLine {
	receiptNumber: string;
	receiptDate: string;
	total: string;
}

/** Everything pdf.ts and csv.ts need. Add groups (e.g. per day) here when the legacy report has them. */
export interface TemplateData {
	header: ReportHeader;
	lines: TemplateLine[];
	/** TODO(verify): the totals the legacy report prints in its footer. */
	grandTotal: string;
}

/** Legacy lblDateRange. TODO(layout): check the exact separator (" - " or " to ") in the legacy report. */
export function rangeLine({ from, to }: TemplateParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

/** One query row → one printed line (legacy newRS.AddNew ... with Format(x, "currency")). */
function toLine(row: TemplateRow): TemplateLine {
	return {
		receiptNumber: row.ReceiptNumber ?? '',
		receiptDate: usDate(row.ReceiptDay),
		total: formatCurrency(toUnits(row.Total)),
	};
}

export function buildTemplateData(rows: TemplateRow[], params: TemplateParams, ctx: BuildContext): TemplateData {
	// TODO(procedure): logic the legacy app did in a stored procedure or VB loop (subtotals, carry-overs,
	// skipped rows) goes here as small named helpers. Sum money in bigint units (toUnits), never Number.
	let grandTotal = 0n;
	for (const row of rows) grandTotal += toUnits(row.Total);

	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map(toLine),
		grandTotal: formatCurrency(grandTotal),
	};
}
