/**
 * DRAFT. PDF in the legacy ADRRefundReport layout. Positions (inches) from ADRRefundReport.Designer.vb;
 * page settings from CLedgerRefundReport.vb (legal landscape, margins 0.32/0.25/0.25/0.18).
 * TODO(layout): fonts and alignment come from the designer's .resx stylesheet (not copied yet).
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { RefundData, RefundLine } from './build';

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.5,
	headerHeight: 1.448,
	detailHeight: 0.198,
	footerHeight: 0.25,
};

const titleBox: TextBox = { left: 5.041, top: 0.094, width: 3.781, height: 0.286, size: 14, face: 'bold', align: 'center' };
const subtitleBox = { left: 5.041, width: 3.781, height: 0.198, size: 8.25, face: 'bold', align: 'center' } as const;
const printedBox: TextBox = { left: 10.406, top: 0.094, width: 2.989, height: 0.2, size: 8.25, face: 'italic', align: 'right' };
const pageNumberBox: TextBox = { left: 6.062, top: 0, width: 2.687, height: 0.2, size: 8.25, align: 'center' };

const columns: ReadonlyArray<{ label: string; field: keyof RefundLine; left: number; top: number; width: number }> = [
	{ label: 'Receipt Number', field: 'receiptNumber', left: 0.151, top: 1.135, width: 1.391 },
	{ label: 'Refund Name', field: 'sendTo', left: 1.542, top: 1.135, width: 2.593 },
	{ label: 'Refund Address', field: 'address', left: 3.468, top: 1.146, width: 4.522 },
	{ label: 'Refund Amount', field: 'refundAmount', left: 8.094, top: 1.146, width: 1.479 },
	{ label: 'Payment Type', field: 'paymentType', left: 9.573, top: 1.135, width: 1.391 },
	{ label: 'Receipt Amount', field: 'receiptTotal', left: 11.0, top: 1.135, width: 1.391 },
];

export async function renderRefundPdf({ header, lines, noRecords }: RefundData): Promise<Uint8Array> {
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	const rows: Partial<RefundLine>[] = noRecords ? [{ receiptNumber: 'No records found.' }] : lines;
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows,
		header(section) {
			section.text(titleBox, header.title);
			section.text({ ...subtitleBox, top: 0.38 }, header.registerLine);
			section.text({ ...subtitleBox, top: 0.578 }, header.countyLine);
			section.text({ ...subtitleBox, top: 0.776 }, header.rangeLine);
			section.text(printedBox, `Printed ${printed}`);
			for (const { label, left, top } of columns) section.text({ left, top, width: 1.479, height: 0.198, size: 8.25, face: 'bold' }, label);
			section.horizontalLine(0.01, 1.344, 12.99, 1);
		},
		detail(section, line) {
			for (const { field, left, width } of columns) section.text({ left, width, top: 0, height: 0.198, size: 8.25 }, line[field] ?? '');
		},
		footer(section, numbering) {
			section.text(pageNumberBox, formatReportPageNumber(numbering));
		},
	});
}
