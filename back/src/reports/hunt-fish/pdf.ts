/**
 * Hunting And Fishing Report PDF: legacy ADRHFSummary layout (positions in inches from ADRHFSummary.Designer.vb;
 * page settings from CHFSummaryReport.vb Generate()). The title is set at run time to
 * "Hunting And Fishing Summary Report"; there are no county lines.
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { HuntFishBlock, HuntFishData } from './build';

type DetailRow = Partial<{
	section: string;
	label: string;
	fees: string;
	count: string;
	totalLabel: string;
	totalFees: string;
	totalCount: string;
}>;

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.57,
	headerHeight: 1.043,
	detailHeight: 0.4583334,
	footerHeight: 0.25, // ActiveReports' default when the designer omits Height.
};

const cell = { top: 0, height: 0.2, size: 9.75 };
const detailControls: ReadonlyArray<{ field: keyof DetailRow; box: TextBox }> = [
	{ field: 'section', box: { ...cell, left: 0.052, width: 1, face: 'bold' } },
	{ field: 'label', box: { ...cell, left: 1.262, width: 4.326 } },
	{ field: 'fees', box: { ...cell, left: 5.698, width: 1 } },
	{ field: 'count', box: { ...cell, left: 6.886, width: 1 } },
	{ field: 'totalLabel', box: { ...cell, left: 1.262, width: 4.326, face: 'bold' } },
	{ field: 'totalFees', box: { ...cell, left: 5.698, width: 1, face: 'bold' } },
	{ field: 'totalCount', box: { ...cell, left: 6.886, width: 1, face: 'bold' } },
];

const block = (name: string, total: string, b: HuntFishBlock): DetailRow[] => [
	{ section: name },
	...b.lines,
	{ totalLabel: total, totalFees: b.totalFees, totalCount: b.totalCount },
];

/** Legacy manipulateData() recordset order. */
function detailRows({ licenses, stamps, reportTotal }: HuntFishData): DetailRow[] {
	return [
		...block('Licenses', 'Licenses Total', licenses),
		{},
		...block('Stamps', 'Stamps Total', stamps),
		{},
		{ totalLabel: 'Report Total', totalFees: reportTotal },
	];
}

export async function renderHuntFishPdf(data: HuntFishData): Promise<Uint8Array> {
	const { header } = data;
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: detailRows(data),
		header(section) {
			section.text({ left: 1.75, top: 0.104, width: 4.5, height: 0.315, size: 15.75 }, 'Hunting And Fishing Summary Report');
			section.text({ left: 3, top: 0.5, width: 1.865, height: 0.2, size: 8.25 }, header.rangeLine);
			section.text({ left: 5.698, top: 0.748, width: 1, height: 0.2, size: 11.25, face: 'bold' }, 'Fees');
			section.text({ left: 6.886, top: 0.748, width: 1, height: 0.2, size: 11, face: 'bold' }, 'Count');
			section.text({ left: 7.106, top: 0.219, width: 2.599, height: 0.2, size: 8.25, face: 'italic' }, `Printed ${printed}`);
		},
		detail(section, row) {
			for (const { field, box } of detailControls) section.text(box, row[field] ?? '');
		},
		footer(section, numbering) {
			section.text({ left: 3.583, top: 0, width: 2.287, height: 0.2 }, formatReportPageNumber(numbering));
		},
	});
}
