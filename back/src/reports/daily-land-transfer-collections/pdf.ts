/**
 * Daily Land Transfer Collections PDF: legacy ADRLedgerDailyLandTransferCollections layout
 * (positions in inches from ADRLedgerDailyLandTransferCollections.Designer.vb).
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { LandTransferData, LandTransferLine } from './build';

/** One detail band: an item line, a blank spacer, the totals line, or the "No matching records." line. */
type DetailRow = Partial<LandTransferLine & { landTransferFeeTotal: string; exciseTaxTotal: string }>;

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13,
	headerHeight: 1.260917,
	detailHeight: 0.2083334,
	// The designer omits Height, so PageFooter uses ActiveReports 9's default.
	footerHeight: 0.25,
};

const titleBox: TextBox = { left: 5.802, top: 0, width: 3, height: 0.25, size: 14.5, align: 'center' };
const subtitleBox = { left: 5.2395, width: 4.125, height: 0.25, size: 8.5, align: 'center' } as const;
const printedBox: TextBox = { left: 9.574, top: 0.05, width: 3.02, height: 0.2, size: 8.25, face: 'italic', align: 'right' };
const pageNumberBox: TextBox = { left: 5.719, top: 0, width: 2.542, height: 0.2 };

const columnHeadings = [
	{ label: 'Document Number', left: 0.146, width: 2.104 },
	{ label: 'Book', left: 2.25, width: 0.4890001 },
	{ label: 'Page', left: 3.5, width: 1.219 },
	{ label: 'Receipt Number', left: 4.969, width: 2.104 },
	{ label: 'Land Transfer Fee', left: 7.885, width: 2.104 },
	{ label: 'Excise Tax', left: 10.49, width: 2.104 },
];
const detailControls: ReadonlyArray<{ field: keyof DetailRow; box: TextBox }> = [
	{ field: 'docNo', box: { left: 0.146, top: 0, width: 1.854, height: 0.1979167 } },
	{ field: 'book', box: { left: 2.25, top: 0, width: 1, height: 0.1979167 } },
	{ field: 'page', box: { left: 3.5, top: 0, width: 1, height: 0.1979167 } },
	{ field: 'receiptNumber', box: { left: 4.969, top: 0, width: 2.593, height: 0.1979167 } },
	{ field: 'landTransferFee', box: { left: 7.897, top: 0, width: 2.092, height: 0.1979167 } },
	{ field: 'exciseTax', box: { left: 10.49, top: 0, width: 2.091999, height: 0.1979167 } },
	{ field: 'landTransferFeeTotal', box: { left: 7.897, top: 0, width: 2.091999, height: 0.1979167, size: 9.75, face: 'bold' } },
	{ field: 'exciseTaxTotal', box: { left: 10.502, top: 0, width: 2.091999, height: 0.1979167, size: 9.75, face: 'bold' } },
];

/** Legacy recordset rows: items, then a blank row and the totals row; or the single "No matching records." row. */
function detailRows({ lines, totals }: LandTransferData): DetailRow[] {
	if (!lines.length) return [{ landTransferFee: 'No matching records.' }];
	return [...lines, {}, { landTransferFeeTotal: totals.landTransferFee, exciseTaxTotal: totals.exciseTax }];
}

export async function renderLandTransferPdf(data: LandTransferData): Promise<Uint8Array> {
	const { header } = data;
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);

	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: detailRows(data),
		header(section) {
			section.text(titleBox, header.title);
			section.text({ ...subtitleBox, top: 0.3125, face: 'bold' }, header.registerLine);
			section.text({ ...subtitleBox, top: 0.5, face: 'bold' }, header.countyLine);
			section.text({ ...subtitleBox, top: 0.6875 }, header.rangeLine);
			for (const { label, left, width } of columnHeadings) {
				section.text({ left, top: 0.9900001, width, height: 0.1979167, size: 11.25, face: 'bold' }, label);
			}
			section.horizontalLine(0, 1.188, 12.792, 1);
			section.text(printedBox, `Printed ${printed}`);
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
