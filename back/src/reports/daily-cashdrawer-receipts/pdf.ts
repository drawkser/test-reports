/**
 * DRAFT. PDF in the legacy ADRLedgerDailyStationReceipts layout (positions in inches from its .Designer.vb;
 * page settings from CLedgerDailyReceiptsReport.vb: legal landscape, margins 0.32/0.34/0.25/0.18).
 * TODO(layout): legacy packs a whole drawer into ONE growing detail record (values joined with line breaks,
 * totals 0.2" below); here each receipt is its own row and the totals follow as a separate row.
 * Fonts/alignment are in the .resx stylesheet (not copied yet).
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type SectionCanvas,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { CashDrawerData, CashDrawerLine, CashDrawerTotals } from './build';

type DetailRow = { drawer?: string; line?: CashDrawerLine; total?: CashDrawerTotals; text?: string };

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.34, left: 0.25, right: 0.18 },
	printWidth: 13.5,
	headerHeight: 1.26,
	detailHeight: 0.2,
	footerHeight: 0.3,
};

const titleBox: TextBox = { left: 4.531, top: 0.04, width: 3.365, height: 0.2, size: 12, face: 'bold', align: 'center' };
const subtitleBox = { left: 4.229, width: 3.988, height: 0.2, size: 8.25, face: 'bold', align: 'center' } as const;
const printedBox: TextBox = { left: 9.854, top: 0.04, width: 2.948, height: 0.2, size: 8.25, face: 'italic', align: 'right' };
const pageNumberBox: TextBox = { left: 5.625, top: 0, width: 2.542, height: 0.2, size: 8.25, align: 'center' };
const cell = { top: 0, height: 0.2, size: 8.25 } as const;

/** Header labels; Label3 reads "Cash Drawer" for this report type (Generate() overrides it). */
const headings = [
	{ label: 'Entry Time', left: 1.214, width: 1.168 },
	{ label: 'Receipt #', left: 2.663, width: 0.897 },
	{ label: 'Customer Name', left: 3.92, width: 1.199 },
	{ label: '# of Checks', left: 7.403, width: 0.814 },
	{ label: 'Check Amount', left: 8.217, width: 1.11 },
	{ label: 'Cash Amount', left: 8.841, width: 1.463 },
	{ label: 'ACH Amt', left: 9.997, width: 1.304 },
	{ label: 'Card Amt', left: 11.501, width: 0.887 },
	{ label: 'Escrow Act Amt', left: 12.138, width: 1.352 },
];
/** txtCheckAmount ... txtEscrowAccountAmount, and their *Total twins. */
const amounts = [
	{ key: 'check', left: 8.413, totalLeft: 8.41 },
	{ key: 'cash', left: 9.39, totalLeft: 9.439 },
	{ key: 'ach', left: 10.387, totalLeft: 10.364 },
	{ key: 'payAccount', left: 11.474, totalLeft: 11.388 },
	{ key: 'escrow', left: 12.576, totalLeft: 12.542 },
] as const;

function detailRows({ groups, combined }: CashDrawerData): DetailRow[] {
	const rows: DetailRow[] = groups.flatMap((g) => [
		...g.lines.map((line, i) => ({ drawer: i === 0 ? g.drawer : undefined, line })),
		{ total: g.total },
		{},
	]);
	if (!groups.length) rows.push({ text: 'No records found' }); // TODO(verify): legacy wording/placement
	return [...rows, { total: combined }];
}

function drawLine(section: SectionCanvas, line: CashDrawerLine) {
	section.text({ ...cell, left: 1.047, width: 1.397 }, line.entryTime);
	section.text({ ...cell, left: 2.563, width: 1.189 }, line.receiptNumber);
	section.text({ ...cell, left: 3.752, width: 3.578 }, line.customerName);
	section.text({ ...cell, left: 7.403, width: 0.814, align: 'right' }, line.checkCount);
	for (const { key, left } of amounts) section.text({ ...cell, left, width: 0.914, align: 'right' }, line[key]);
}

function drawTotal(section: SectionCanvas, total: CashDrawerTotals) {
	const bold = { ...cell, face: 'bold' } as const;
	section.text({ ...bold, left: 5.518, width: 1.667, align: 'right' }, total.label);
	section.text({ ...bold, left: 7.498, width: 0.719, align: 'right' }, total.checkCount);
	for (const { key, totalLeft } of amounts) section.text({ ...bold, left: totalLeft, width: 0.92, align: 'right' }, total[key]);
}

export async function renderCashDrawerPdf(data: CashDrawerData): Promise<Uint8Array> {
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
			section.text(printedBox, `Printed ${printed}`);
			section.text({ left: 0, top: 0.837, width: 0.897, height: 0.367, size: 8.25, face: 'bold' }, 'Cash Drawer');
			for (const { label, left, width } of headings) section.text({ left, top: 1.021, width, height: 0.183, size: 8.25, face: 'bold' }, label);
		},
		detail(section, row) {
			if (row.drawer) section.text({ ...cell, left: 0, width: 1.047 }, row.drawer);
			if (row.text) section.text({ ...cell, left: 0, width: 3 }, row.text);
			if (row.line) drawLine(section, row.line);
			if (row.total) drawTotal(section, row.total);
		},
		footer(section, numbering) {
			section.text(pageNumberBox, formatReportPageNumber(numbering));
		},
	});
}
