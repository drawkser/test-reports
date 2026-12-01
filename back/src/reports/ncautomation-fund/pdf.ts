/**
 * NC Automation Fund PDF: legacy ADRNCAutomationFund layout (letter portrait; positions in inches from
 * ADRNCAutomationFund.Designer.vb, page settings from CLedgerNCAutomationFundReport.vb Generate()).
 * This legacy layout has no county lines.
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { AutomationFundData, AutomationFundLine } from './build';

type DetailRow = Partial<AutomationFundLine>;

const layout = {
	width: 8.5,
	height: 11,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 8.03125,
	headerHeight: 1.020833,
	// TODO(verify): the designer's Detail is 0.604" tall for one 0.2" line (about 15 lines per page); confirm
	//   against a legacy print whether the band really prints that tall.
	detailHeight: 0.6041666,
	footerHeight: 0.25, // ActiveReports' default when the designer omits Height.
};

// TODO(layout): headings are underlined and wrap onto two lines in legacy; the shared renderer prints one line.
const headings: ReadonlyArray<{ label: string; left: number; width: number; align?: 'center' }> = [
	{ label: 'Deposit Date', left: 0, width: 0.979 },
	{ label: 'Total Deposit', left: 0.979, width: 0.979 },
	{ label: 'Less Excise Tax', left: 1.958, width: 0.739, align: 'center' },
	{ label: 'Less 1.5% Supp Ret', left: 2.697, width: 0.729, align: 'center' },
	{ label: 'Less Fldpln Mapping', left: 3.516, width: 0.729, align: 'center' },
	{ label: '# Marriage Licenses', left: 4.415, width: 0.729, align: 'center' },
	{ label: 'Less Marriage', left: 5.224, width: 0.729, align: 'center' },
	{ label: 'Total Subject To 10%', left: 6.117, width: 0.729, align: 'center' },
	{ label: 'Automation Fund', left: 6.996, width: 0.729, align: 'center' },
];

const cell = { top: 0, height: 0.2, size: 8 };
const detailControls: ReadonlyArray<{ field: keyof DetailRow; box: TextBox }> = [
	{ field: 'depositDate', box: { ...cell, left: 0, width: 0.979 } },
	{ field: 'totalDeposit', box: { ...cell, left: 0.979, width: 0.979 } },
	{ field: 'lessTax', box: { ...cell, left: 1.958, width: 0.739 } },
	{ field: 'lessSuppRet', box: { ...cell, left: 2.697, width: 0.729 } },
	{ field: 'lessFloodplain', box: { ...cell, left: 3.516, width: 0.729 } },
	{ field: 'marriageLicenseCount', box: { ...cell, left: 4.415, width: 0.729 } },
	{ field: 'lessMarriages', box: { ...cell, left: 5.224, width: 0.729 } },
	{ field: 'totalSubject', box: { ...cell, left: 6.117, width: 0.729 } },
	{ field: 'automationFund', box: { ...cell, left: 6.996, width: 0.729 } },
	{ field: 'boldTotal', box: { ...cell, left: 0, width: 0.979, face: 'bold' } },
];

/** Legacy manipulateData() recordset: days, month TOTAL + 2 blank rows, ..., REPORT TOTAL; or "No records". */
function detailRows({ months, reportTotal }: AutomationFundData): DetailRow[] {
	if (!months.length) return [{ depositDate: 'No records' }];
	const rows: DetailRow[] = [];
	for (const m of months) rows.push(...m.days, m.total, {}, {});
	rows.push(reportTotal);
	return rows;
}

export async function renderAutomationFundPdf(data: AutomationFundData): Promise<Uint8Array> {
	const { header } = data;
	// Legacy "Printed {RunDateTime:MM/dd/yy hh:mm:ss}" (two-digit year).
	const run = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	const printed = `${run.slice(0, 6)}${run.slice(8)}`;
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: detailRows(data),
		header(section) {
			section.text({ left: 1.594, top: 0.12, width: 4.979, height: 0.2, size: 12, face: 'bold', align: 'center' }, header.title);
			section.text({ left: 1.115, top: 0.32, width: 5.791, height: 0.2, size: 10, face: 'bold', align: 'center' }, header.rangeLine);
			for (const { label, left, width, align } of headings) {
				section.text({ left, top: 0.629, width, height: 0.283, size: 8, face: 'bold', align }, label);
			}
			// TODO(layout): ReportInfo2 is 0.509" tall and wraps "Printed" over two lines in legacy.
			section.text({ left: 6.344, top: 0.12, width: 1.479, height: 0.509 }, `Printed ${printed}`);
		},
		detail(section, row) {
			for (const { field, box } of detailControls) section.text(box, row[field] ?? '');
		},
		footer(section, numbering) {
			section.text({ left: 3.426, top: 0, width: 2.667, height: 0.2 }, formatReportPageNumber(numbering));
		},
	});
}
