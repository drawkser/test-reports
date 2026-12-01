/**
 * DRAFT. PDF in the legacy ADRLedgerQuickSummaryReport layout (positions in inches from its .Designer.vb).
 * Shared with the rollup, which shows "Category" instead of "Date" in the column header.
 * TODO(layout): page settings are copied from the other ledger reports (legal landscape); confirm in
 * CLedgerReportSummary.GenerateQuick. Fonts and text alignment come from the .resx stylesheet (not copied yet).
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { QuickSummaryData, QuickSummaryLine } from './build';

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.5,
	headerHeight: 1.23,
	detailHeight: 0.198,
	footerHeight: 0.25,
};

const titleBox: TextBox = { left: 4.822, top: 0.104, width: 4.24, height: 0.26, size: 14, face: 'bold', align: 'center' };
const subtitleBox = { left: 4.822, width: 4.24, height: 0.197, size: 8.25, face: 'bold', align: 'center' } as const;
const printedBox: TextBox = { left: 9.958, top: 0.18, width: 3.281, height: 0.2, size: 8.25, face: 'italic', align: 'right' };
const pageNumberBox: TextBox = { left: 5.537, top: 0, width: 2.687, height: 0.2, size: 8.25, align: 'center' };
const headerLabel = { top: 1.031, height: 0.198, size: 8.25, face: 'bold' } as const;

/** Detail controls (txtCategory, txtRDate, ...). Total and heading fields print bold. TODO(layout): confirm faces/alignment. */
const fields: ReadonlyArray<{ field: keyof QuickSummaryLine; left: number; width: number; bold?: boolean; right?: boolean }> = [
	{ field: 'category', left: 0.063, width: 2.042, bold: true },
	{ field: 'rDate', left: 0.063, width: 1.25 },
	{ field: 'genericHeader', left: 0.8, width: 2.114, bold: true },
	{ field: 'code', left: 0.8, width: 3.0 }, // overlaps Name in the designer too; fee-type totals use it
	{ field: 'name', left: 1.85, width: 3.05 },
	{ field: 'count', left: 4.9, width: 1.0, right: true },
	{ field: 'totals', left: 4.9, width: 0.95, right: true },
	{ field: 'lineTotal', left: 5.662, width: 1.017, right: true },
	{ field: 'fee1', left: 6.662, width: 0.9, right: true },
	{ field: 'fee2', left: 7.516, width: 0.9, right: true },
	{ field: 'fee3', left: 8.168, width: 0.95, right: true },
	{ field: 'fee4', left: 9.27, width: 0.95, right: true },
	{ field: 'feeL1', left: 6.562, width: 0.9, bold: true },
	{ field: 'feeL2', left: 7.416, width: 0.8, bold: true },
	{ field: 'feeL3', left: 8.168, width: 0.8, bold: true },
	{ field: 'feeL4', left: 9.218, width: 0.8, bold: true },
];

export async function renderQuickSummaryPdf({ header, lines, rollup }: QuickSummaryData): Promise<Uint8Array> {
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: lines,
		header(section) {
			section.text(titleBox, header.title); // TODO(layout): legacy rollup title reads "Ledger Quick Summary Report - Roll-up"
			section.text({ ...subtitleBox, top: 0.38 }, header.registerLine);
			section.text({ ...subtitleBox, top: 0.577 }, header.countyLine);
			section.text({ ...subtitleBox, top: 0.743 }, header.rangeLine);
			section.text(printedBox, `Printed ${printed}`);
			// lblDateHeader / lblCategoryHeader share a position; GenerateQuick shows one of them.
			section.text({ ...headerLabel, left: 0.063, width: 1.698 }, rollup ? 'Category' : 'Date');
			section.text({ ...headerLabel, left: 2.167, width: 1.698 }, 'Receipt Code');
			section.text({ ...headerLabel, left: 4.764, width: 0.677 }, 'Count');
			section.text({ ...headerLabel, left: 5.537, width: 0.771 }, 'Total');
			section.horizontalLine(0, 1.229, 13.239, 1);
		},
		detail(section, line) {
			for (const { field, left, width, bold, right } of fields) {
				section.text({ left, width, top: 0, height: 0.198, size: 8.25, face: bold ? 'bold' : 'regular', align: right ? 'right' : 'left' }, line[field] ?? '');
			}
		},
		footer(section, numbering) {
			section.text(pageNumberBox, formatReportPageNumber(numbering));
		},
	});
}
