/**
 * ACH Transfer Details Report PDF (also the by-vendor report's): legacy ADRACHTransferSummaryReport layout
 * (positions in inches from ADRACHTransferSummaryReport.Designer.vb; page setup and title from
 * CLedgerACHReport.Generate). The designer has no "Printed …" stamp, so none is drawn.
 */
import { formatReportPageNumber, renderFixedSectionReport, type TextBox } from '../shared/pdf/activeReportsLayout';
import type { AchTransferData } from './build';

/** One detail band of the legacy recordset (only the set fields print). */
type DetailRow = Partial<{
	date: string;
	receiptNumber: string;
	vendor: string;
	amount: string;
	payer: string;
	line1: string;
	instrType: string;
	book: string;
	page: string;
	time: string;
	totalLabel: string;
	totalAmount: string;
}>;

const layout = {
	width: 14, // PaperWidth 14 / PaperHeight 8.5 "Legal Landscape" (set in Generate)
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.57, // Generate: PaperWidth - Margins.Left - Margins.Right
	headerHeight: 1.250167,
	detailHeight: 0.2189167,
	footerHeight: 0.25, // ActiveReports' default when the designer omits Height.
};

// lblTitle is 2.927" wide (left 5.594), too narrow for "ACH Transfer Details by Vendor Report" at 14.25pt:
// legacy wrapped it and its 0.23" height cut the second line off. Widened to 5" around the same center
// (7.0575") so the whole title prints; the shorter "ACH Transfer Detail Report" lands where it always did.
const titleBox: TextBox = { left: 4.5575, top: 0, width: 5, height: 0.23, size: 14.25, align: 'center' };
const subtitleBox = { left: 5.479, width: 3.187, height: 0.2, size: 8.25, face: 'bold', align: 'center' } as const;
const pageNumberBox: TextBox = { left: 5.65675, top: 0.025, width: 2.374, height: 0.2 }; // ReportInfo1, Normal style (Arial 10)

const headings = [
	{ label: 'Date', left: 0.09400082, width: 0.8329992 },
	{ label: 'Receipt #', left: 1, width: 1.093 },
	{ label: 'Vendor Name', left: 2.271001, width: 1.845 },
	{ label: 'Amount', left: 4.587, width: 1.271001 },
	{ label: 'From', left: 6, width: 1.271001 },
	{ label: 'Line 1', left: 7.458, width: 1.271001 },
	{ label: 'Instr Type', left: 9.813001, width: 0.8229997 },
	{ label: 'Book', left: 10.818, width: 0.823 },
	{ label: 'Page', left: 11.724, width: 0.823 },
	{ label: 'Time', left: 12.599, width: 0.823 },
];
const detail = { height: 0.1979167, size: 8.25 };
const detailControls: ReadonlyArray<{ field: keyof DetailRow; box: TextBox }> = [
	{ field: 'date', box: { ...detail, left: 0.09399986, top: 0, width: 0.9060001 } },
	{ field: 'receiptNumber', box: { ...detail, left: 1, top: 0, width: 1.271 } },
	{ field: 'vendor', box: { ...detail, left: 2.271, top: 0, width: 2.177 } },
	{ field: 'amount', box: { ...detail, left: 4.587, top: 0.021, width: 1.271 } },
	{ field: 'payer', box: { ...detail, left: 6, top: 0.021, width: 1.271 } },
	{ field: 'line1', box: { ...detail, left: 7.458, top: 0.021, width: 2.281 } },
	{ field: 'instrType', box: { ...detail, left: 9.813001, top: 0, width: 0.9010001 } },
	{ field: 'book', box: { ...detail, left: 10.818, top: 0, width: 0.9060003 } },
	{ field: 'page', box: { ...detail, left: 11.724, top: 0, width: 0.8230001 } },
	{ field: 'time', box: { ...detail, left: 12.599, top: 0, width: 0.9060003 } },
	{ field: 'totalLabel', box: { ...detail, left: 2.271, top: 0, width: 2.177, face: 'bold' } },
	{ field: 'totalAmount', box: { ...detail, left: 4.587, top: 0.021, width: 1.271, face: 'bold' } },
];

/**
 * Legacy manipulateData() recordset: item lines (receipt columns on a receipt's first item, the date on a
 * day's first line); after each day a blank row, "<day> Total:", the vendor totals and a blank row; then a
 * blank row, "Report Total:" and the vendor report totals. With no ACH payment at all: the single
 * "No ACH records found." row (in the Vendor Name column).
 */
function detailRows({ days, reportTotal, vendorReportTotals, noRecords }: AchTransferData): DetailRow[] {
	if (noRecords) return [{ vendor: 'No ACH records found.' }];
	const rows: DetailRow[] = [];
	for (const day of days) {
		for (const l of day.lines) {
			const instrument = { instrType: l.instrType, book: l.book, page: l.page, time: l.time };
			const receipt = l.firstOfReceipt
				? { receiptNumber: l.receiptNumber, vendor: l.vendor, amount: l.amount, payer: l.payer, line1: l.line1 }
				: {};
			rows.push({ date: l.firstOfDay ? l.receiptDate : undefined, ...receipt, ...instrument });
		}
		rows.push({}, { totalLabel: `${day.day} Total:`, totalAmount: day.total });
		for (const v of day.vendorTotals) rows.push({ totalLabel: v.label, totalAmount: v.amount });
		rows.push({});
	}
	rows.push({}, { totalLabel: 'Report Total:', totalAmount: reportTotal });
	for (const v of vendorReportTotals) rows.push({ totalLabel: v.label, totalAmount: v.amount });
	return rows;
}

export async function renderAchTransferPdf(data: AchTransferData): Promise<Uint8Array> {
	const { header } = data;
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: detailRows(data),
		header(section) {
			section.text(titleBox, header.title);
			section.text({ ...subtitleBox, top: 0.27 }, header.registerLine); // lblLabel1: ClerkName, ClerkTitle
			section.text({ ...subtitleBox, top: 0.47 }, header.countyLine); // lblLabel2: CountyName, State
			section.text({ ...subtitleBox, top: 0.67 }, header.rangeLine); // lblRange
			for (const { label, left, width } of headings) {
				section.text({ left, top: 1.05, width, height: 0.2, size: 8.25, face: 'bold' }, label);
			}
			section.horizontalLine(0.0000004768372, 1.25, 13.75, 1);
		},
		detail(section, row) {
			for (const { field, box } of detailControls) {
				section.text(box, row[field] ?? '');
			}
		},
		footer(section, numbering) {
			section.text(pageNumberBox, formatReportPageNumber(numbering));
		},
	});
}
