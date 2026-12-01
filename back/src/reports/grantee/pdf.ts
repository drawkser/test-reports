/**
 * Grantee Report PDF: legacy ADRLedgerPikeKYGranteeReport layout (positions in inches from
 * ADRLedgerPikeKYGranteeReport.Designer.vb; page settings from CLedgerPikeKyGranteeReport.vb Generate()).
 * Shared with grantee-pike-booktype-filter. Book headers and total lines reuse the Grantee column
 * (label) and the money columns, exactly like the legacy recordset.
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { GranteeData, GranteeItemLine, GranteeLine } from './build';

type Field = Exclude<keyof GranteeItemLine, 'kind' | 'shortGrantor'>;

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.57,
	headerHeight: 1.1875,
	// TODO(verify): the designer omits the Detail height; its controls are 0.23" tall.
	detailHeight: 0.23,
	footerHeight: 0.25, // ActiveReports' default when the designer omits Height.
};

// TODO(layout): headings are 0.282" tall and wrap onto two lines in legacy ("NO. OF / PAGES").
const headings: ReadonlyArray<{ label: string; left: number; width: number }> = [
	{ label: 'NAME OF GRANTEE OR MORTGAGES', left: 0.156, width: 3.177 },
	{ label: 'KIND OF INSTRUMENT', left: 5.008, width: 1.292041 },
	{ label: 'DOC TAX', left: 7, width: 0.583 },
	{ label: 'BOOK', left: 7.583, width: 0.406 },
	{ label: 'PAGE', left: 8.083, width: 0.406 },
	{ label: 'NO. OF PAGES', left: 8.751, width: 0.468 },
	{ label: 'DATE RECORDED', left: 9.219001, width: 1 },
	{ label: 'CLERK FEE', left: 10.219, width: 0.447 },
	{ label: 'PD OR OTHER', left: 10.666, width: 0.447 },
	{ label: 'POSTAGE', left: 11.113, width: 0.635 },
	{ label: 'STATE FEE', left: 11.748, width: 0.447 },
	{ label: 'DOC STORAGE FEE', left: 12.195, width: 0.562 },
	{ label: 'HOUSING TR FUND', left: 12.757, width: 0.826 },
];

const cell = { top: 0, height: 0.23, size: 8 };
const columns: ReadonlyArray<{ field: Field; box: TextBox }> = [
	{ field: 'grantee', box: { ...cell, left: 0.156, width: 4.708 } },
	{ field: 'instrument', box: { ...cell, left: 5.008, width: 1.992 } },
	{ field: 'tax', box: { ...cell, left: 6.968, width: 0.615 } },
	{ field: 'book', box: { ...cell, left: 7.583, width: 0.5 } },
	{ field: 'pages', box: { ...cell, left: 8.083, width: 0.406 } },
	{ field: 'pageCount', box: { ...cell, left: 8.751, width: 0.468 } },
	{ field: 'date', box: { ...cell, left: 9.219001, width: 1 } },
	{ field: 'clerkFee', box: { ...cell, left: 10.219, width: 0.447 } },
	{ field: 'pd', box: { ...cell, left: 10.666, width: 0.447 } },
	{ field: 'postage', box: { ...cell, left: 11.113, width: 0.635 } },
	{ field: 'stateFee', box: { ...cell, left: 11.748, width: 0.447 } },
	{ field: 'archive', box: { ...cell, left: 12.195, width: 0.562 } },
	{ field: 'housing', box: { ...cell, left: 12.757, width: 0.826 } },
];

/** The values each recordset row puts in the designer's DataFields. */
function cells(line: GranteeLine): Partial<Record<Field, string>> {
	switch (line.kind) {
		case 'item':
			return line;
		case 'bookHeader':
			return { grantee: line.text };
		case 'total': {
			const { label, ...money } = line;
			return { grantee: label, ...money };
		}
		case 'blank':
			return {};
	}
}

export async function renderGranteePdf(data: GranteeData): Promise<Uint8Array> {
	const { header } = data;
	// Legacy "Printed {RunDateTime:MM/dd/yy}" (date only, two-digit year).
	const run = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	const printed = `${run.slice(0, 6)}${run.slice(8, 10)}`;
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: data.lines.map(cells),
		header(section) {
			section.text({ left: 4.084, top: 0.083, width: 4.667, height: 0.231, size: 15.75, align: 'center' }, 'Grantee Ledger Report');
			section.text({ left: 5.156, top: 0.314, width: 2.479, height: 0.231, size: 8, align: 'center' }, header.rangeLine);
			section.text({ left: 9.396001, top: 0.114, width: 2.75, height: 0.2 }, `Printed ${printed}`);
			for (const { label, left, width } of headings) section.text({ left, top: 0.76, width, height: 0.282, size: 8, face: 'bold' }, label);
			section.horizontalLine(0.01041667, 1.156, 13.57292, 1);
		},
		detail(section, row) {
			for (const { field, box } of columns) section.text(box, row[field] ?? '');
		},
		footer(section, numbering) {
			// TODO(layout): the designer has no PageFooter controls; confirm legacy prints no page number.
			section.text({ left: 5.5, top: 0, width: 2.5, height: 0.2, size: 8, align: 'center' }, formatReportPageNumber(numbering));
		},
	});
}
