/**
 * Daily Check Report PDF: legacy ADRLedgerChecks layout (positions in inches from ADRLedgerChecks.Designer.vb).
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { DailyCheckData } from './build';

/** One detail band of the legacy recordset (only the set fields print). */
type DetailRow = Partial<{
	receiptNumber: string;
	payer: string;
	line1: string;
	line2: string;
	checkNumber: string;
	amount: string;
	dailyTotalLabel: string;
	dailyTotalAmount: string;
	reportTotalLabel: string;
	reportTotalAmount: string;
}>;

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.57,
	headerHeight: 1.447583,
	detailHeight: 0.1, // CLedgerChecksReport overrides the designer's detail height at runtime.
	footerHeight: 0.25, // ActiveReports' default when the designer omits Height.
};

const titleBox: TextBox = { left: 5.041, top: 0.094, width: 3.781, height: 0.286, size: 14, align: 'center' };
const subtitleBox = { left: 5.041, width: 3.781, height: 0.1979167, size: 8.25, face: 'bold', align: 'center' } as const;
const printedBox: TextBox = { left: 10.344, top: 0.09400001, width: 3.051, height: 0.2, size: 8.25, face: 'italic', align: 'right' };
const pageNumberBox: TextBox = { left: 6.062, top: 0, width: 2.687, height: 0.2, size: 8.25, align: 'center' };

const columns = [
	{ label: 'Receipt Number', field: 'receiptNumber', left: 0.151, width: 1.391 },
	{ label: 'From', field: 'payer', left: 1.542, width: 2.593 },
	{ label: 'Line 1', field: 'line1', left: 4.135, width: 2.782 },
	{ label: 'Line 2', field: 'line2', left: 6.917, width: 2.656 },
	{ label: 'Check Number', field: 'checkNumber', left: 9.573001, width: 1.391 },
	{ label: 'Amount', field: 'amount', left: 11, width: 1.391 },
] as const;
const totalControls = [
	{ field: 'dailyTotalLabel', left: 9.573001, width: 1.427001 },
	{ field: 'dailyTotalAmount', left: 11, width: 1.391 },
	{ field: 'reportTotalLabel', left: 0.151, width: 1.391 },
	{ field: 'reportTotalAmount', left: 1.542, width: 2.593 },
] as const;
const detailBox = { top: 0, height: 0.1979167, size: 8.25 };

/** Legacy manipulateData() recordset: checks, a blank/total/blank trio per printed day total, then the report total. */
function detailRows({ days, reportTotal, noRecords }: DailyCheckData): DetailRow[] {
	if (noRecords) return [{ payer: 'No records found.' }];
	const rows: DetailRow[] = [];
	for (const day of days) {
		for (const check of day.checks) {
			const receipt = check.firstCheckOfReceipt
				? { receiptNumber: check.receiptNumber, payer: check.payer, line1: check.line1, line2: check.line2 }
				: {};
			rows.push({ ...receipt, checkNumber: check.checkNumber, amount: check.amount });
		}
		if (day.total !== null) rows.push({}, { dailyTotalLabel: `${day.day} Total:`, dailyTotalAmount: day.total }, {});
	}
	rows.push({}, { reportTotalLabel: 'Report Total:', reportTotalAmount: reportTotal });
	return rows;
}

export async function renderDailyCheckPdf(data: DailyCheckData): Promise<Uint8Array> {
	const { header } = data;
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: detailRows(data),
		header(section) {
			section.text(titleBox, header.title);
			section.text({ ...subtitleBox, top: 0.38 }, header.registerLine);
			section.text({ ...subtitleBox, top: 0.578 }, header.countyLine);
			section.text({ ...subtitleBox, top: 0.776 }, header.rangeLine);
			for (const { label, left } of columns) {
				section.text({ ...detailBox, left, top: 1.135, width: 1.479, face: 'bold' }, label);
			}
			section.horizontalLine(0.01041667, 1.34375, 12.98958, 1);
			section.text(printedBox, `Printed ${printed}`);
		},
		detail(section, row) {
			for (const { field, left, width } of columns) {
				section.text({ ...detailBox, left, width }, row[field] ?? '');
			}
			for (const { field, left, width } of totalControls) {
				section.text({ ...detailBox, left, width, face: 'bold' }, row[field] ?? '');
			}
		},
		footer(section, numbering) {
			section.text(pageNumberBox, formatReportPageNumber(numbering));
		},
	});
}
