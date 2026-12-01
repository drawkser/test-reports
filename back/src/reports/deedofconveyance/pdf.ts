/**
 * Deed Of Conveyance PDF: legacy ADRLedgerDeedOfConveyance layout (positions in inches from
 * ADRLedgerDeedOfConveyance.Designer.vb; page settings from CLedgerDeedConveyanceReport.vb Generate()).
 * This legacy layout has no county lines: title, range, "Printed ..." and underlined column headings.
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { DeedOfConveyanceData } from './build';

/** One legacy recordset row: a deed line, a party line, a divider, the total, or "No Records Found.". */
type DetailRow = Partial<{
	date: string;
	book: string;
	page: string;
	docNo: string;
	description: string;
	valuation: string;
	code: string;
	surname: string;
	given1: string;
	given2: string;
	divider: string;
	totalLabel: string;
	total: string;
}>;

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.57,
	headerHeight: 1.115,
	detailHeight: 0.2083334,
	footerHeight: 0.25, // ActiveReports' default when the designer omits Height.
};

const DIVIDER = '_'.repeat(192);

// TODO(layout): headings are underlined in legacy (text-decoration: underline); the shared renderer has no underline.
const headings: ReadonlyArray<{ label: string; left: number; top: number; width: number }> = [
	{ label: 'Date', left: 0.209, top: 0.63, width: 0.322 },
	{ label: 'Code', left: 0.209, top: 0.88, width: 0.322 },
	{ label: 'Surname', left: 0.625, top: 0.88, width: 0.625 },
	{ label: 'Book', left: 1.333, top: 0.63, width: 0.322 },
	{ label: 'Page', left: 1.917, top: 0.63, width: 0.322 },
	{ label: 'DocNo', left: 2.428, top: 0.63, width: 0.52 },
	{ label: 'Description', left: 3.5, top: 0.63, width: 0.791 },
	{ label: 'Given1', left: 5.938, top: 0.88, width: 0.53 },
	{ label: 'Given2', left: 8.97, top: 0.88, width: 0.635 },
	{ label: 'Valuation', left: 9.907001, top: 0.63, width: 1.197 },
];

const cell = { top: 0, height: 0.188, size: 8.25 };
// Grantor and grantee controls share the same boxes in the designer, so one set serves both.
const detailControls: ReadonlyArray<{ field: keyof DetailRow; box: TextBox }> = [
	{ field: 'code', box: { ...cell, left: 0.209, width: 0.322 } },
	{ field: 'date', box: { ...cell, left: 0.209, width: 1.041 } },
	{ field: 'surname', box: { ...cell, left: 0.625, width: 5.187 } },
	{ field: 'book', box: { ...cell, left: 1.333, width: 0.322 } },
	{ field: 'page', box: { ...cell, left: 1.917, width: 0.322 } },
	{ field: 'docNo', box: { ...cell, left: 2.428, width: 0.822 } },
	{ field: 'description', box: { ...cell, left: 3.5, width: 4.291 } },
	{ field: 'given1', box: { ...cell, left: 5.938, width: 2.645 } },
	{ field: 'given2', box: { ...cell, left: 8.97, width: 1.78 } },
	{ field: 'valuation', box: { ...cell, left: 9.907001, width: 1.02 } },
	{ field: 'totalLabel', box: { ...cell, left: 8.724, width: 1.183, face: 'bold' } },
	{ field: 'total', box: { ...cell, left: 9.921, width: 1.646, face: 'bold' } },
	{ field: 'divider', box: { ...cell, left: 0, width: 12.469, size: 8 } },
];

/** Legacy manipulateData() recordset order. */
function detailRows({ deeds, valuationTotal }: DeedOfConveyanceData): DetailRow[] {
	if (!deeds.length) return [{ surname: 'No Records Found.' }];
	const rows: DetailRow[] = [];
	deeds.forEach((deed, i) => {
		const { date, book, page, docNo, description, valuation } = deed;
		rows.push({ date, book, page, docNo, description, valuation }, ...deed.grantors, ...deed.grantees);
		if (i < deeds.length - 1) rows.push({ divider: DIVIDER });
	});
	rows.push({ totalLabel: 'Valuation Total:', total: valuationTotal });
	return rows;
}

export async function renderDeedOfConveyancePdf(data: DeedOfConveyanceData): Promise<Uint8Array> {
	const { header } = data;
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: detailRows(data),
		header(section) {
			section.text({ left: 4.75, top: 0, width: 2.51, height: 0.3126667, size: 14, align: 'center' }, 'Deed Of Conveyance');
			section.text({ left: 4.75, top: 0.313, width: 2.51, height: 0.1982083, size: 8.25, align: 'center' }, header.rangeLine);
			for (const { label, left, top, width } of headings) {
				section.text({ left, top, width, height: 0.188, size: 8.25, face: 'bold' }, label);
			}
			section.horizontalLine(0, 1.068, 11.865, 1);
			section.text({ left: 8.797001, top: 0.113, width: 2.77, height: 0.2, size: 8.25, face: 'italic', align: 'right' }, `Printed ${printed}`);
		},
		detail(section, row) {
			for (const { field, box } of detailControls) section.text(box, row[field] ?? '');
		},
		footer(section, numbering) {
			section.text({ left: 4.667, top: 0, width: 2.687, height: 0.2, size: 8.25, align: 'center' }, formatReportPageNumber(numbering));
		},
	});
}
