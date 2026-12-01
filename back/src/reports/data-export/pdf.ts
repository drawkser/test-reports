/**
 * Data Backup Report PDF: legacy ADRDataExport layout (positions in inches from ADRDataExport.Designer.vb;
 * margins from CDataBackupLog.vb GenerateReport(): left 1600, right 10, top/bottom 100 twips).
 * TODO(layout): GenerateReport() never sets the paper; the designer's PrintWidth (12.73") only fits legal
 *   landscape, so 14 x 8.5 is assumed.
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { BackupLogLine, DataExportData } from './build';

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 100 / 1440, bottom: 100 / 1440, left: 1600 / 1440, right: 10 / 1440 },
	printWidth: 12.73408,
	headerHeight: 1.291667,
	detailHeight: 0.2291666,
	footerHeight: 0.25, // ActiveReports' default when the designer omits Height.
};

const subtitleBox = { left: 4.628, width: 3.271, height: 0.1979167, size: 8.25, face: 'bold', align: 'center' } as const;

const columns: ReadonlyArray<{ label: string; field: keyof BackupLogLine; headingLeft: number; left: number; width: number }> = [
	{ label: 'Date', field: 'date', headingLeft: 0.258, left: 0.258, width: 1.271 },
	{ label: 'Export Type', field: 'exportType', headingLeft: 1.529, left: 1.529, width: 1.656 },
	{ label: 'Description', field: 'description', headingLeft: 3.185, left: 3.185, width: 4.333 },
	{ label: 'Output Location', field: 'outputLocation', headingLeft: 7.621, left: 7.581, width: 3.541 },
	{ label: 'User', field: 'username', headingLeft: 11.185, left: 11.185, width: 1.479 },
];

export async function renderDataExportPdf(data: DataExportData): Promise<Uint8Array> {
	const { header, lines } = data;
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	const rows: Partial<BackupLogLine>[] = lines.length ? lines : [{ date: 'No matching records.' }];
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows,
		header(section) {
			section.text({ left: 4.628, top: 0.175, width: 3.271, height: 0.286, size: 12, face: 'bold', align: 'center' }, header.title);
			section.text({ ...subtitleBox, top: 0.461 }, header.registerLine);
			section.text({ ...subtitleBox, top: 0.659 }, header.countyLine);
			// TODO(layout): lblRange is only 1.927" wide at 9.75pt bold; check the range fits.
			section.text({ left: 5.212, top: 0.857, width: 1.927, height: 0.1979167, size: 9.75, face: 'bold', align: 'center' }, header.rangeLine);
			for (const { label, headingLeft } of columns) {
				section.text({ left: headingLeft, top: 1.055, width: 1.479, height: 0.1979167, size: 9.75, face: 'bold' }, label);
			}
			section.horizontalLine(0.187, 1.253, 12.513, 1);
			section.text({ left: 9.423, top: 0.261, width: 2.674, height: 0.2, size: 8.25, face: 'italic', align: 'right' }, `Printed ${printed}`);
		},
		detail(section, row) {
			for (const { field, left, width } of columns) {
				const box: TextBox = { left, top: 0, width, height: 0.1979167, size: 8.25 };
				section.text(box, row[field] ?? '');
			}
		},
		footer(section, numbering) {
			section.text({ left: 5.212, top: 0.05, width: 2.687, height: 0.2, size: 8.25, align: 'center' }, formatReportPageNumber(numbering));
		},
	});
}
