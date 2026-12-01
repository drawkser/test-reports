/**
 * DRAFT. PDF in the legacy ADRLedgerFeeDistribution layout (positions in inches from its .Designer.vb).
 * TODO(layout): the designer says 8.5 x 11 paper but places "Printed:" at 11.4" (PrintWidth 13.03), so the
 * report container must switch to legal landscape at run time; confirm in CCSControls. Fonts are in the .resx
 * stylesheet. The designer has an empty page footer (no page number); one is printed here like the other reports.
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { FeeDistributionData, FeeDistributionLine } from './build';

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.03,
	headerHeight: 0.979,
	detailHeight: 0.458,
	footerHeight: 0.25,
};

/** The designer's fixed title (Label1). */
const PRINTED_TITLE = 'Ledger Report - Fee Distribution';
const titleBox: TextBox = { left: 5.0625, top: 0, width: 3, height: 0.25, size: 14, face: 'bold', align: 'center' };
const subtitleBox = { left: 4.5, width: 4.125, height: 0.25, size: 10, face: 'bold', align: 'center' } as const;
const printedBox: TextBox = { left: 11.375, top: 0.0625, width: 1.5, height: 0.1875, size: 8.25, face: 'italic' };
const pageNumberBox: TextBox = { left: 5.0625, top: 0, width: 3, height: 0.2, size: 8.25, align: 'center' };
const labelBox: TextBox = { left: 1.5, top: 0, width: 5, height: 0.1875, size: 10 };
const valueBox: TextBox = { left: 6.625, top: 0, width: 2.4375, height: 0.1875, size: 10, align: 'right' };

export async function renderFeeDistributionPdf({ header, lines }: FeeDistributionData): Promise<Uint8Array> {
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	// Legacy prints nothing when there are no rows (message box instead). TODO(verify): wording for the PDF.
	const rows: FeeDistributionLine[] = lines.length ? lines : [{ label: 'No data can be found for the selected date range.', value: '' }];
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows,
		header(section) {
			section.text(titleBox, PRINTED_TITLE);
			section.text({ ...subtitleBox, top: 0.3125 }, header.registerLine);
			section.text({ ...subtitleBox, top: 0.5 }, header.countyLine);
			section.text({ ...subtitleBox, top: 0.6875 }, header.rangeLine);
			// "Printed:" label + lblPrinted. TODO(layout): lblPrinted's format (designer sample "10/10/2009").
			section.text(printedBox, `Printed: ${printed}`);
		},
		detail(section, line) {
			section.text(labelBox, line.label);
			section.text(valueBox, line.value);
		},
		footer(section, numbering) {
			section.text(pageNumberBox, formatReportPageNumber(numbering));
		},
	});
}
