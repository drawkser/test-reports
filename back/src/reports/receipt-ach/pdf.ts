/**
 * Daily ACH Report PDF: legacy ADRACHTransferSummaryReport layout (positions in inches from
 * ADRACHTransferSummaryReport.Designer.vb; page setup from CLedgerACHReport.Generate).
 *
 * Legacy used this same designer for all three ACH reports. For RPT_RECEIPT_ACH it filled only the
 * Date / Receipt # / Vendor Name / Amount and total fields, yet still printed the From, Line 1, Instr
 * Type, Book, Page and Time headings over empty columns, and its title fell into the `Else` branch
 * ("ACH Transfer Detail Report"). Here the empty headings are left out and the title is the report's
 * own name ("Daily ACH Report"); every other position, font and line is the designer's.
 * The designer has no "Printed …" stamp, so none is drawn.
 */
import { formatReportPageNumber, renderFixedSectionReport, type TextBox } from '../shared/pdf/activeReportsLayout';
import type { DailyAchData } from './build';

/** One detail band of the legacy recordset (only the set fields print). */
type DetailRow = Partial<{
	date: string;
	receiptNumber: string;
	vendor: string;
	amount: string;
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

const titleBox: TextBox = { left: 5.594, top: 0, width: 2.927, height: 0.23, size: 14.25, align: 'center' };
const subtitleBox = { left: 5.479, width: 3.187, height: 0.2, size: 8.25, face: 'bold', align: 'center' } as const;
const pageNumberBox: TextBox = { left: 5.65675, top: 0.025, width: 2.374, height: 0.2 }; // ReportInfo1, Normal style (Arial 10)

const headings = [
	{ label: 'Date', left: 0.09400082, width: 0.8329992 },
	{ label: 'Receipt #', left: 1, width: 1.093 },
	{ label: 'Vendor Name', left: 2.271001, width: 1.845 },
	{ label: 'Amount', left: 4.587, width: 1.271001 },
];
const detailControls: ReadonlyArray<{ field: keyof DetailRow; box: TextBox }> = [
	{ field: 'date', box: { left: 0.09399986, top: 0, width: 0.9060001, height: 0.1979167, size: 8.25 } },
	{ field: 'receiptNumber', box: { left: 1, top: 0, width: 1.271, height: 0.1979167, size: 8.25 } },
	{ field: 'vendor', box: { left: 2.271, top: 0, width: 2.177, height: 0.1979167, size: 8.25 } },
	{ field: 'amount', box: { left: 4.587, top: 0.021, width: 1.271, height: 0.1979167, size: 8.25 } },
	{ field: 'totalLabel', box: { left: 2.271, top: 0, width: 2.177, height: 0.1979167, size: 8.25, face: 'bold' } },
	{ field: 'totalAmount', box: { left: 4.587, top: 0.021, width: 1.271, height: 0.1979167, size: 8.25, face: 'bold' } },
];

/**
 * Legacy manipulateData() recordset: receipts; after each day a blank row, "<day> Total:", the vendor
 * totals and a blank row; then a blank row, "Report Total:" and the vendor report totals.
 * With no ACH payment at all: the single "No ACH records found." row (in the Vendor Name column).
 */
function detailRows({ days, reportTotal, vendorReportTotals, noRecords }: DailyAchData): DetailRow[] {
	if (noRecords) return [{ vendor: 'No ACH records found.' }];
	const rows: DetailRow[] = [];
	for (const day of days) {
		for (const r of day.receipts) {
			rows.push({ date: r.firstOfDay ? r.receiptDate : undefined, receiptNumber: r.receiptNumber, vendor: r.vendor, amount: r.amount });
		}
		rows.push({}, { totalLabel: `${day.day} Total:`, totalAmount: day.total });
		for (const v of day.vendorTotals) rows.push({ totalLabel: v.label, totalAmount: v.amount });
		rows.push({});
	}
	rows.push({}, { totalLabel: 'Report Total:', totalAmount: reportTotal });
	for (const v of vendorReportTotals) rows.push({ totalLabel: v.label, totalAmount: v.amount });
	return rows;
}

export async function renderDailyAchPdf(data: DailyAchData): Promise<Uint8Array> {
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
