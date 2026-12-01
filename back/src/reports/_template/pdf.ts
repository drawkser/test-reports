/**
 * TEMPLATE. PDF in the legacy ActiveReports layout.
 * TODO(layout): copy every position (inches) from the legacy <ADRLedgerXxx>.Designer.vb and the
 * page settings from the CLedger...Report.vb that prints it. The numbers below are placeholders.
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { TemplateData, TemplateLine } from './build';

/** One detail band. Partial: blank spacer rows and total rows only set some fields. */
type DetailRow = Partial<TemplateLine & { grandTotalLabel: string; grandTotal: string }>;

const layout = {
	width: 14, // TODO(layout): PaperWidth (legal landscape = 14 x 8.5)
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13,
	headerHeight: 1.25,
	detailHeight: 0.2,
	footerHeight: 0.25, // ActiveReports' default when the designer omits Height.
};

const titleBox: TextBox = { left: 5, top: 0, width: 4, height: 0.25, size: 14, align: 'center' };
const subtitleBox = { left: 5, width: 4, height: 0.2, size: 8.25, face: 'bold', align: 'center' } as const;
const printedBox: TextBox = { left: 9.5, top: 0.05, width: 3, height: 0.2, size: 8.25, face: 'italic', align: 'right' };
const pageNumberBox: TextBox = { left: 5.5, top: 0, width: 2.5, height: 0.2, size: 8.25, align: 'center' };

const columns: ReadonlyArray<{ label: string; field: keyof DetailRow; left: number; width: number }> = [
	{ label: 'Receipt Number', field: 'receiptNumber', left: 0.15, width: 2 },
	{ label: 'Receipt Date', field: 'receiptDate', left: 2.25, width: 1.5 },
	{ label: 'Total', field: 'total', left: 4, width: 1.5 },
];
const totalControls: ReadonlyArray<{ field: keyof DetailRow; left: number; width: number }> = [
	{ field: 'grandTotalLabel', left: 2.25, width: 1.5 },
	{ field: 'grandTotal', left: 4, width: 1.5 },
];
const detailBox = { top: 0, height: 0.2, size: 8.25 };

/** The legacy recordset, row by row (including blank spacer rows and the "no records" text). */
function detailRows({ lines, grandTotal }: TemplateData): DetailRow[] {
	if (!lines.length) return [{ receiptNumber: 'No records found.' }]; // TODO(layout): legacy wording and column
	return [...lines, {}, { grandTotalLabel: 'Total:', grandTotal }];
}

export async function renderTemplatePdf(data: TemplateData): Promise<Uint8Array> {
	const { header } = data;
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: detailRows(data),
		header(section) {
			section.text(titleBox, header.title);
			section.text({ ...subtitleBox, top: 0.3 }, header.registerLine);
			section.text({ ...subtitleBox, top: 0.5 }, header.countyLine);
			section.text({ ...subtitleBox, top: 0.7 }, header.rangeLine);
			for (const { label, left, width } of columns) {
				section.text({ ...detailBox, left, width, top: 1, face: 'bold' }, label);
			}
			section.horizontalLine(0, 1.2, 12.8, 1);
			section.text(printedBox, `Printed ${printed}`);
		},
		detail(section, row) {
			for (const { field, left, width } of columns) section.text({ ...detailBox, left, width }, row[field] ?? '');
			for (const { field, left, width } of totalControls) section.text({ ...detailBox, left, width, face: 'bold' }, row[field] ?? '');
		},
		footer(section, numbering) {
			section.text(pageNumberBox, formatReportPageNumber(numbering));
		},
	});
}
