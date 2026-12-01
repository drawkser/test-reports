/**
 * DRAFT. PDF in the legacy ADRLedgerCreditCards layout. Positions (inches) from ADRLedgerCreditCards.Designer.vb;
 * page settings from CLedgerCreditCardReport.vb (legal landscape, margins 0.32/0.25/0.25/0.18).
 * TODO(layout): fonts and alignment come from the designer's .resx stylesheet (not copied yet).
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { CreditCardData, CreditCardLine } from './build';

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.5,
	headerHeight: 1.448,
	detailHeight: 0.198,
	footerHeight: 0.25,
};

/** The designer's fixed title (the menu calls the report "Credit Card Activity"). */
const PRINTED_TITLE = 'Daily Credit Card Report';
const titleBox: TextBox = { left: 5.041, top: 0.094, width: 3.781, height: 0.286, size: 14, face: 'bold', align: 'center' };
const subtitleBox = { left: 5.041, width: 3.781, height: 0.198, size: 8.25, face: 'bold', align: 'center' } as const;
const printedBox: TextBox = { left: 10.406, top: 0.094, width: 2.989, height: 0.2, size: 8.25, face: 'italic', align: 'right' };
const pageNumberBox: TextBox = { left: 6.062, top: 0, width: 2.687, height: 0.2, size: 8.25, align: 'center' };

const headings = [
	{ label: 'Receipt Number', left: 0.151, top: 1.135, width: 1.479 },
	{ label: 'From', left: 1.938, top: 1.146, width: 1.479 },
	{ label: 'Transaction Date', left: 4.676, top: 1.146, width: 1.479 },
	{ label: 'Bank Transfer Reference', left: 6.479, top: 1.146, width: 1.781 },
	{ label: 'Amount', left: 11.0, top: 1.135, width: 1.479 },
];
const fields: ReadonlyArray<{ field: keyof CreditCardLine; left: number; width: number; bold?: boolean }> = [
	{ field: 'receiptNumber', left: 0.151, width: 1.391 },
	{ field: 'from', left: 1.938, width: 2.593 },
	{ field: 'transactionDate', left: 4.676, width: 1.391 },
	{ field: 'bankTransferReference', left: 6.479, width: 2.787 },
	{ field: 'amount', left: 11.0, width: 1.391 },
	{ field: 'totalLabel', left: 9.573, width: 1.427, bold: true },
	{ field: 'totalAmount', left: 11.0, width: 1.391, bold: true },
	{ field: 'reportTotalLabel', left: 0.151, width: 1.391, bold: true },
	{ field: 'reportTotalAmount', left: 1.542, width: 2.593, bold: true },
];

export async function renderCreditCardPdf({ header, lines }: CreditCardData): Promise<Uint8Array> {
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: lines,
		header(section) {
			section.text(titleBox, PRINTED_TITLE);
			section.text({ ...subtitleBox, top: 0.38 }, header.registerLine);
			section.text({ ...subtitleBox, top: 0.578 }, header.countyLine);
			section.text({ ...subtitleBox, top: 0.776 }, header.rangeLine);
			section.text(printedBox, `Printed ${printed}`);
			for (const { label, left, top, width } of headings) section.text({ left, top, width, height: 0.198, size: 8.25, face: 'bold' }, label);
			section.horizontalLine(0.01, 1.344, 12.99, 1);
		},
		detail(section, line) {
			for (const { field, left, width, bold } of fields) {
				section.text({ left, width, top: 0, height: 0.198, size: 8.25, face: bold ? 'bold' : 'regular' }, line[field] ?? '');
			}
		},
		footer(section, numbering) {
			section.text(pageNumberBox, formatReportPageNumber(numbering));
		},
	});
}
