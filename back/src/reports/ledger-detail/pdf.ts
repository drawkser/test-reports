/**
 * Ledger Detail PDF: legacy ADRLedgerDetailedReport layout (positions in inches from
 * ADRLedgerDetailedReport.Designer.vb; page settings from CWVDetailedLedgerReport.vb Generate(), which sets the
 * Detail height to 0.1" and lets it grow to the controls' 0.188"). Every recordset row reuses the same Detail
 * band: only the fields a row sets print.
 * TODO(layout): Orange uses ADRLedgerDetailedReport_Refund (extra Refund column; gap:refunds); not ported.
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { DetailField, LedgerDetailData } from './build';

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.57,
	headerHeight: 1.329361,
	detailHeight: 0.188,
	footerHeight: 0.25, // ActiveReports' default when the designer omits Height.
};

const h = 0.188;
const b = (left: number, width: number, bold = false, extra: Partial<TextBox> = {}): TextBox => ({
	left, top: 0, width, height: h, size: 8.25, ...(bold ? { face: 'bold' as const } : {}), ...extra,
});

/** Detail controls by DataField. */
const controls: Record<DetailField, TextBox> = {
	voidedItems: b(0, 1.151, true),
	sectionBreak: b(0, 13.4, false, { size: 8 }),
	receiptNumber: b(0, 1.151, true),
	rDate: b(1.151, 0.87475, true),
	receiverName: b(2.527, 1.472, true),
	from: b(3.999, 1.9, true),
	line1: b(5.939, 1.9, true),
	line2: b(7.839, 1.9, true, { top: 0.003 }),
	code: b(0.162, 0.87475),
	rTime: b(1.037, 0.718),
	book: b(1.75, 0.5),
	page: b(2.12, 0.407),
	docNo: b(2.527, 0.9),
	lineTotal: b(3.317, 0.87475),
	fees: b(3.999, 5.985),
	lineTotals: b(1.151, 1.844, true),
	boldLineTotal: b(3.317, 0.682, true),
	feeCategoryTotal: b(1.151, 2.116),
	cash: b(9.739, 0.54, true),
	check: b(10.279, 0.54, true),
	ach: b(10.819, 0.54, true),
	payAccount: b(11.359, 0.54, true),
	escrowAccount: b(11.899, 0.54, true),
	change: b(12.439, 0.54, true, { top: 0.003 }),
	receiptTotal: b(12.979, 0.54, true),
	checkAmount: b(10.279, 0.54),
	payAccountAmount: b(11.359, 0.54),
	checkNumber: b(12.423, 0.54, false, { top: 0.003 }),
};

// TODO(layout): several headings are two-line (e.g. "Receipt / Total" in a 0.302" box); the renderer prints one line.
const headings: ReadonlyArray<[string, number, number, number]> = [
	['Receipt #', 0, 0.968, 0.87475], ['Code', 0.162, 1.082, 0.322], ['Instr #', 2.527, 1.082, 0.87475],
	['Received By', 2.527, 0.968, 3.125], ['Date', 1.151, 0.968, 0.87475], ['Time', 1.151, 1.082, 0.87475],
	['Book', 1.807, 1.082, 0.87475], ['Page', 2.12, 1.082, 0.87475], ['Fees', 3.999, 1.082, 0.87475],
	['Line Total', 3.317, 1.082, 0.87475], ['From', 3.999, 0.968, 0.87475], ['Line 1', 5.994, 0.968, 0.87475],
	['Cash', 9.739, 0.968, 0.87475], ['Check', 10.279, 0.968, 0.87475], ['Receipt Total', 12.979, 0.968, 0.49],
	['Line 2', 7.894001, 0.968, 0.87475], ['ACH', 10.819, 0.968, 0.87475], ['Card', 11.359, 0.968, 0.87475],
	['Escrow', 11.899, 0.968, 0.87475], ['Change', 12.423, 0.968, 0.87475],
];

const subtitleBox = { left: 5.364, width: 3.208, height: 0.1982084, size: 8.25, face: 'bold', align: 'center' } as const;
const filterBox = { left: 8.844001, width: 3.208, height: 0.1982084, size: 8.25, face: 'bold', align: 'center' } as const;

export async function renderLedgerDetailPdf(data: LedgerDetailData): Promise<Uint8Array> {
	const { header } = data;
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: data.lines,
		header(section) {
			section.text({ left: 5.729, top: 0, width: 2.51, height: 0.3126667, size: 14, align: 'center' }, header.title);
			section.text({ ...subtitleBox, top: 0.313 }, header.registerLine);
			section.text({ ...subtitleBox, top: 0.511 }, header.countyLine);
			section.text({ left: 5.729, top: 0.709, width: 2.51, height: 0.1982083, size: 8.25, align: 'center' }, header.rangeLine);
			section.text({ ...filterBox, top: 0.511 }, data.departmentLine);
			section.text({ ...filterBox, top: 0.709 }, data.locationLine);
			for (const [label, left, top, width] of headings) section.text({ left, top, width, height: h, size: 8.25, face: 'bold' }, label);
			section.horizontalLine(0, 1.27, 13.4, 1);
			section.text({ left: 10.614, top: 0.062, width: 2.745, height: 0.251, size: 8.25, face: 'italic', align: 'right' }, `Printed ${printed}`);
		},
		detail(section, line) {
			for (const [field, value] of Object.entries(line) as [DetailField, string][]) section.text(controls[field], value);
		},
		footer(section, numbering) {
			section.text({ left: 5.652, top: 0, width: 2.687, height: 0.2, size: 8.25, align: 'center' }, formatReportPageNumber(numbering));
		},
	});
}
