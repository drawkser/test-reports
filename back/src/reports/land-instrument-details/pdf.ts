/**
 * Ledger - Land Instrument Details PDF: legacy ADRLandInstrumentDetailReport layout (positions in inches from
 * ADRLandInstrumentDetailReport.Designer.vb; section heights and page settings from Generate()).
 * This legacy layout has no county lines: title, criteria, "Printed: mm/dd/yyyy" and column headings only.
 * Controls without a font-size use the ActiveReports default (Arial 10pt).
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { LandInstrumentData, LandInstrumentLine } from './build';

type DetailRow = Partial<LandInstrumentLine & { totalLabel: string; totalAmount: string }>;

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.57,
	// Generate() sets PageHeader.Height = 1095 twips (0.76"), but the headings sit at 0.6875-0.9375, so the
	// section grows to fit them. TODO(verify): compare the first detail row's position with a legacy print.
	headerHeight: 0.9375,
	detailHeight: 500 / 1440, // Generate(): "determines how many records are on a page"
	footerHeight: 500 / 1440,
};

const titleBox: TextBox = { left: 4.9375, top: 0.0625, width: 3.1875, height: 0.25, size: 14.5, align: 'center' };
const criteriaBox: TextBox = { left: 3.75, top: 0.375, width: 5.5, height: 0.25, size: 12, align: 'center' };
const printedLabelBox: TextBox = { left: 10.8125, top: 0.1875, width: 1.1875, height: 0.1875, align: 'right' };
const printedDateBox: TextBox = { left: 12, top: 0.1875, width: 0.9375, height: 0.1875, face: 'italic' };
const pageNumberBox: TextBox = { left: 5.271, top: 0, width: 2.687, height: 0.2, size: 8.25, align: 'center' };

const headings: ReadonlyArray<{ label: string; box: TextBox }> = [
	{ label: 'Doc #', box: { left: 0.1875, top: 0.6875, width: 1.125, height: 0.25 } },
	{ label: 'Grantor', box: { left: 0.875, top: 0.6875, width: 1.125, height: 0.25 } },
	{ label: 'Grantee', box: { left: 2.9375, top: 0.625, width: 1.125, height: 0.25 } },
	{ label: 'Date', box: { left: 5.0625, top: 0.6875, width: 1.125, height: 0.1875 } },
	{ label: 'Book', box: { left: 6, top: 0.6875, width: 1.125, height: 0.25 } },
	{ label: 'Page', box: { left: 6.5625, top: 0.6875, width: 0.4375, height: 0.25 } },
	{ label: 'Kind', box: { left: 7.125, top: 0.6875, width: 1.125, height: 0.25 } },
	{ label: 'Description', box: { left: 8.4375, top: 0.6875, width: 1.125, height: 0.25 } },
	{ label: 'Amount', box: { left: 11.9375, top: 0.6875, width: 1.125, height: 0.25, align: 'right' } },
];

const detailControls: ReadonlyArray<{ field: keyof DetailRow; box: TextBox }> = [
	{ field: 'docNo', box: { left: 0.1875, top: 0, width: 0.625, height: 0.125 } },
	{ field: 'grantor', box: { left: 0.875, top: 0, width: 2, height: 0.125 } },
	{ field: 'grantee', box: { left: 2.9375, top: 0, width: 2.0625, height: 0.125 } },
	{ field: 'date', box: { left: 5.0625, top: 0, width: 0.8125, height: 0.125 } },
	{ field: 'book', box: { left: 6, top: 0, width: 0.4375, height: 0.125 } },
	{ field: 'page', box: { left: 6.5625, top: 0, width: 0.4375, height: 0.125 } },
	{ field: 'kind', box: { left: 7.125, top: 0, width: 1.125, height: 0.125 } },
	{ field: 'description', box: { left: 8.4375, top: 0, width: 3.4375, height: 0.135 } },
	{ field: 'amount', box: { left: 11.9375, top: 0, width: 1.1875, height: 0.125, align: 'right' } },
	{ field: 'totalLabel', box: { left: 10.8125, top: 0, width: 1.0625, height: 0.125, face: 'bold', align: 'right' } },
	{ field: 'totalAmount', box: { left: 11.9375, top: 0, width: 1.1875, height: 0.2, face: 'bold', align: 'right' } },
];

/** Legacy newRS: the lines then "Total:", or a single "No matching records." in the Grantor column. */
function detailRows({ lines, total }: LandInstrumentData): DetailRow[] {
	if (!lines.length) return [{ grantor: 'No matching records.' }];
	return [...lines, { totalLabel: 'Total:', totalAmount: total }];
}

export async function renderLandInstrumentPdf(data: LandInstrumentData): Promise<Uint8Array> {
	const { header } = data;
	// Legacy lblPrintDate = Format(Now, "mm/dd/yyyy") (date only).
	const printedDate = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE).slice(0, 10);
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: detailRows(data),
		header(section) {
			section.text(titleBox, 'Land Instrument Detail Report');
			section.text(criteriaBox, header.rangeLine);
			section.text(printedLabelBox, 'Printed:');
			section.text(printedDateBox, printedDate);
			for (const { label, box } of headings) section.text({ ...box, face: 'bold' }, label);
			section.horizontalLine(0.125, 0.875, 13.06944, 5);
		},
		detail(section, row) {
			for (const { field, box } of detailControls) section.text(box, row[field] ?? '');
		},
		footer(section, numbering) {
			section.text(pageNumberBox, formatReportPageNumber(numbering));
		},
	});
}
