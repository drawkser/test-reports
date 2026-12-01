/**
 * Daily Receipts - Station / Personnel Ledger PDF: legacy ADRLedgerDailyStationReceipts layout
 * (positions in inches from ADRLedgerDailyStationReceipts.Designer.vb; page settings from
 * CLedgerDailyReceiptsReport.vb Generate()). Shared with daily-personnel-receipts.
 *
 * TODO(layout): legacy prints ONE CanGrow detail band per group (all receipts of the group joined with
 * line breaks in each cell, then the total line at Top 0.2 under short rule lines). The shared renderer
 * has fixed-height rows only, so here each receipt is its own row and the total line is a row after them.
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { DailyReceiptLine, DailyReceiptsData, DailyReceiptTotals } from './build';

/** One detail row: a receipt line (with the group name on the first one), a total line, or "No records found". */
type DetailRow = Partial<DailyReceiptLine & { group: string; total: DailyReceiptTotals }>;

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.34, left: 0.25, right: 0.18 },
	printWidth: 13.57,
	headerHeight: 1.26,
	detailHeight: 0.2,
	footerHeight: 350 / 1440, // Generate() sets PageFooter.Height = 350 twips.
};

const titleBox: TextBox = { left: 4.531, top: 0.04, width: 3.365, height: 0.2, size: 12, face: 'bold', align: 'center' };
const subtitleBox = { left: 4.229, width: 3.988, height: 0.2, size: 8.25, face: 'bold', align: 'center' } as const;
const filterBox = { left: 9.068001, width: 3.208, height: 0.1982084, size: 8.25, face: 'bold', align: 'center' } as const;
// ReportInfo1 "Printed {RunDateTime:M/d/yyyy hh:mm:ss}". TODO(layout): legacy uses M/d (no leading zeros) and no italic.
const printedBox: TextBox = { left: 9.854, top: 0.04, width: 2.948, height: 0.2 };
const pageNumberBox: TextBox = { left: 5.625, top: 0, width: 2.542, height: 0.2 };

const headings: ReadonlyArray<{ label: string; box: TextBox }> = [
	{ label: 'Workstation/ Personnel', box: { left: 0, top: 0.837, width: 0.897, height: 0.367, align: 'center' } },
	{ label: 'Entry Time', box: { left: 1.214, top: 1.021, width: 1.168, height: 0.183 } },
	{ label: 'Receipt #', box: { left: 2.663, top: 1.021, width: 0.897, height: 0.183 } },
	{ label: 'Customer Name', box: { left: 3.92, top: 1.021, width: 1.199, height: 0.183 } },
	{ label: '# of Checks', box: { left: 7.403, top: 1.021, width: 0.814, height: 0.183 } },
	{ label: 'Check Amount', box: { left: 8.217, top: 1.021, width: 1.110001, height: 0.183, align: 'right' } },
	{ label: 'Cash Amount', box: { left: 8.841001, top: 1.021, width: 1.463, height: 0.183, align: 'right' } },
	{ label: 'ACH Amt', box: { left: 9.997001, top: 1.021, width: 1.304001, height: 0.183, align: 'right' } },
	{ label: 'Card Amt', box: { left: 11.501, top: 1.021, width: 0.887, height: 0.183, align: 'right' } },
	{ label: 'Escrow Act Amt', box: { left: 12.138, top: 1.021, width: 1.352, height: 0.183, align: 'right' } },
];

const cell = { top: 0, height: 0.2, size: 8.25 };
const lineControls: ReadonlyArray<{ field: keyof DailyReceiptLine; box: TextBox }> = [
	{ field: 'entryTime', box: { ...cell, left: 1.047, width: 1.397, align: 'right' } },
	{ field: 'receiptNumber', box: { ...cell, left: 2.563, width: 1.189 } },
	{ field: 'customer', box: { ...cell, left: 3.752, width: 3.578 } },
	{ field: 'checkCount', box: { ...cell, left: 7.403, width: 0.814, align: 'right' } },
	{ field: 'checkAmount', box: { ...cell, left: 8.413, width: 0.914, align: 'right' } },
	{ field: 'cashAmount', box: { ...cell, left: 9.39, width: 0.914, align: 'right' } },
	{ field: 'achAmount', box: { ...cell, left: 10.387, width: 0.914, align: 'right' } },
	{ field: 'cardAmount', box: { ...cell, left: 11.474, width: 0.914, align: 'right' } },
	{ field: 'escrowAmount', box: { ...cell, left: 12.576, width: 0.914, align: 'right' } },
];
const bold = { ...cell, face: 'bold', align: 'right' } as const;
const totalControls: ReadonlyArray<{ field: keyof DailyReceiptTotals; box: TextBox }> = [
	{ field: 'label', box: { ...bold, left: 5.518, width: 1.667 } },
	{ field: 'checkCount', box: { ...bold, left: 7.498, width: 0.719 } },
	{ field: 'checkAmount', box: { ...bold, left: 8.410001, width: 0.917 } },
	{ field: 'cashAmount', box: { ...bold, left: 9.439, width: 0.865 } },
	{ field: 'achAmount', box: { ...bold, left: 10.364, width: 0.937 } },
	{ field: 'cardAmount', box: { ...bold, left: 11.388, width: 1 } },
	{ field: 'escrowAmount', box: { ...bold, left: 12.542, width: 0.948 } },
];
/** Line1..Line6: short rules above each total amount (x from, width). */
const totalRules: ReadonlyArray<[number, number]> = [
	[7.402916, 0.814], [8.412917, 0.914], [9.389917, 0.914], [10.38692, 0.914], [11.47392, 0.914], [12.57592, 0.914],
];

/** Legacy getStationRS recordset: per group its receipts then its total; then "Combined Totals: ". */
function detailRows({ groups, combined }: DailyReceiptsData): DetailRow[] {
	if (!groups.length) return [{ group: 'No records found' }];
	const rows: DetailRow[] = [];
	for (const g of groups) {
		g.lines.forEach((line, i) => rows.push(i === 0 ? { ...line, group: g.name } : line));
		rows.push({ total: g.total });
	}
	rows.push({ total: combined });
	return rows;
}

export async function renderDailyReceiptsPdf(data: DailyReceiptsData): Promise<Uint8Array> {
	const { header } = data;
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: detailRows(data),
		header(section) {
			section.text(titleBox, header.title);
			section.text({ ...subtitleBox, top: 0.3 }, header.registerLine);
			section.text({ ...subtitleBox, top: 0.441 }, header.countyLine);
			section.text({ ...subtitleBox, top: 0.74 }, header.rangeLine);
			section.text({ ...filterBox, top: 0.441 }, data.departmentLine);
			section.text({ ...filterBox, top: 0.639 }, data.locationLine);
			for (const { label, box } of headings) section.text({ ...box, size: 10, face: 'bold' }, label);
			section.text(printedBox, `Printed ${printed}`);
		},
		detail(section, row) {
			section.text({ ...cell, left: 0, width: 1.047, face: 'bold' }, row.group ?? '');
			for (const { field, box } of lineControls) section.text(box, row[field] ?? '');
			if (row.total) {
				for (const [left, width] of totalRules) section.horizontalLine(left, 0.008, width, 1);
				for (const { field, box } of totalControls) section.text(box, row.total[field]);
			}
		},
		footer(section, numbering) {
			section.text(pageNumberBox, formatReportPageNumber(numbering));
		},
	});
}
