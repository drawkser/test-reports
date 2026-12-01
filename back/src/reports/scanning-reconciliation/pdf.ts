/**
 * Scanning Reconciliation PDF: legacy ADRLedgerScanRecon layout (positions in inches from
 * ADRLedgerScanRecon.Designer.vb; page settings from CLedgerScanningReconciliationReport.vb Generate()).
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { ScanReconData, ScanReconLine } from './build';

type DetailRow = Partial<ScanReconLine>;

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.57,
	headerHeight: 1.449167,
	detailHeight: 0.2083333,
	footerHeight: 0.25, // ActiveReports' default when the designer omits Height.
};

const subtitleBox = { left: 4.645, width: 4.167, height: 0.24, size: 8.25, face: 'bold', align: 'center' } as const;

// TODO(layout): "Recorded Page Count" (0.65" wide, 0.735" tall) and "Scanned Page Count" wrap onto several lines
//   in legacy; the shared renderer prints one clipped line.
const headings: ReadonlyArray<{ label: string; box: TextBox }> = [
	{ label: 'Doc #', box: { left: 0.302, top: 1.225, width: 1.384, height: 0.198 } },
	{ label: 'Book', box: { left: 1.488, top: 1.225, width: 1.438, height: 0.198 } },
	{ label: 'Page', box: { left: 1.999, top: 1.225, width: 1.438, height: 0.198 } },
	{ label: 'Recorded Date', box: { left: 2.572, top: 1.225, width: 1.438, height: 0.198 } },
	{ label: 'Recorded Page Count', box: { left: 3.916, top: 0.985, width: 0.65, height: 0.735, align: 'center' } },
	{ label: 'Indexing Status', box: { left: 4.51, top: 1.225, width: 1.438, height: 0.198 } },
	{ label: 'Scan Date', box: { left: 5.624, top: 1.225, width: 1.438, height: 0.198 } },
	{ label: 'Scanned Page Count', box: { left: 6.832, top: 1.079, width: 0.73, height: 0.344, align: 'center' } },
	{ label: 'Scan Errors', box: { left: 7.624001, top: 1.225, width: 1.438, height: 0.198 } },
];

const cell = { top: 0, height: 0.2, size: 8.25 };
const detailControls: ReadonlyArray<{ field: keyof DetailRow; box: TextBox }> = [
	{ field: 'flag', box: { ...cell, left: 0, width: 0.24 } },
	{ field: 'docNo', box: { ...cell, left: 0.302, width: 1.186 } },
	{ field: 'book', box: { ...cell, left: 1.488, width: 0.511 } },
	{ field: 'page', box: { ...cell, left: 1.999, width: 0.521 } },
	{ field: 'recordedDate', box: { ...cell, left: 2.572, width: 1.344 } },
	{ field: 'recordedPageCount', box: { ...cell, left: 3.916, width: 0.594, align: 'center' } },
	{ field: 'indexStatus', box: { ...cell, left: 4.51, width: 1.114 } },
	{ field: 'scanDate', box: { ...cell, left: 5.624, width: 1.5 } },
	{ field: 'scannedPageCount', box: { ...cell, left: 6.832, width: 0.73, align: 'center' } },
	{ field: 'scanErrors', box: { ...cell, left: 7.624001, width: 5.792 } },
];

/** Legacy manipulate(): the lines, a blank row, then the three totals (label in RecordedDate, value in RecordedPageCount). */
function detailRows({ lines, totals }: ScanReconData): DetailRow[] {
	return [
		...lines,
		{},
		{ recordedDate: 'Total Docs:', recordedPageCount: totals.docs },
		{ recordedDate: 'Total Recorded Pages:', recordedPageCount: totals.recordedPages },
		{ recordedDate: 'Total Scanned Pages:', recordedPageCount: totals.scannedPages },
	];
}

export async function renderScanReconPdf(data: ScanReconData): Promise<Uint8Array> {
	const { header } = data;
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: detailRows(data),
		header(section) {
			section.text({ left: 4.645, top: 0.136, width: 4.167, height: 0.24, size: 12, face: 'bold', align: 'center' }, header.title);
			section.text({ ...subtitleBox, top: 0.376 }, header.registerLine);
			section.text({ ...subtitleBox, top: 0.557 }, header.countyLine);
			section.text({ ...subtitleBox, top: 0.745 }, header.rangeLine);
			for (const { label, box } of headings) section.text({ ...box, size: 8.25, face: 'bold' }, label);
			section.horizontalLine(0.187, 1.423, 12.8125, 1);
			section.text({ left: 10.136, top: 0.136, width: 3.051, height: 0.2, size: 8.25, face: 'italic', align: 'right' }, `Printed ${printed}`);
		},
		detail(section, row) {
			for (const { field, box } of detailControls) section.text(box, row[field] ?? '');
		},
		footer(section, numbering) {
			section.text({ left: 5.484625, top: 0.025, width: 2.687, height: 0.2, size: 8.25, align: 'center' }, formatReportPageNumber(numbering));
		},
	});
}
