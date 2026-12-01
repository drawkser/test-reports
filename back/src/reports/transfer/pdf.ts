/**
 * Transfer Report PDF: legacy ADRTransferReport layout (positions in inches from ADRTransferReport.Designer.vb;
 * page settings from CLedgerTransferReport.vb Generate()). Each item prints as several detail rows that reuse
 * the same band: data line, part conveyed / exceptions line, remarks line, "Grantors:" + names,
 * "Grantees:" + names, divider. Fonts without a size use the ActiveReports default (10pt).
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { TransferData, TransferItem } from './build';

type DetailRow = Partial<Omit<TransferItem, 'grantors' | 'grantees'> & { party: string; divider: string }>;

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.57,
	headerHeight: 1.041667,
	detailHeight: 0.1770834,
	footerHeight: 0.25, // ActiveReports' default when the designer omits Height.
};

const DIVIDER = '_'.repeat(205);

const headings: ReadonlyArray<{ label: string; left: number; top: number; width: number }> = [
	{ label: 'Date', left: 0, top: 0.525, width: 0.98 },
	{ label: 'District', left: 1.22, top: 0.525, width: 0.98 },
	{ label: 'Map', left: 3.068, top: 0.525, width: 0.98 },
	{ label: 'Parcel', left: 3.888, top: 0.525, width: 0.98 },
	{ label: 'Book', left: 4.798, top: 0.525, width: 0.98 },
	{ label: 'Page', left: 5.328, top: 0.525, width: 0.98 },
	{ label: 'Character Of Interest Conveyed', left: 5.778, top: 0.525, width: 1.761417 },
	{ label: 'Original Quantity', left: 9.509001, top: 0.656, width: 1.430417 },
	{ label: 'Part Conveyed', left: 0.1, top: 0.656, width: 1.68 },
	{ label: 'Exceptions and Reservation', left: 4.598, top: 0.656, width: 1.68 },
	{ label: 'Original Remarks', left: 0.19, top: 0.787, width: 1.68 },
];

const cell = { top: 0, height: 0.14, size: 8 };
const detailControls: ReadonlyArray<{ field: keyof DetailRow; box: TextBox }> = [
	{ field: 'date', box: { ...cell, left: 0.031, width: 1 } },
	{ field: 'divider', box: { ...cell, left: 0, width: 13.146 } },
	{ field: 'partConveyed', box: { ...cell, left: 0.1, width: 4.498 } },
	{ field: 'party', box: { ...cell, left: 0, width: 4 } },
	{ field: 'originalRemarks', box: { ...cell, left: 0.19, width: 6.625 } },
	{ field: 'district', box: { ...cell, left: 1.22, width: 1 } },
	{ field: 'map', box: { ...cell, left: 3.068, width: 1 } },
	{ field: 'parcel', box: { ...cell, left: 3.888, width: 1 } },
	{ field: 'book', box: { ...cell, left: 4.798, width: 0.458 } },
	{ field: 'page', box: { ...cell, left: 5.328, width: 0.45 } },
	{ field: 'characterOfInterestConveyed', box: { ...cell, left: 5.778, width: 3.458 } },
	{ field: 'originalQuantity', box: { ...cell, left: 9.509001, top: 0.037, width: 1 } },
	{ field: 'exceptionsAndReservations', box: { ...cell, left: 4.598, width: 6.58 } },
];

/** Legacy Generate() recordset, row by row. */
function detailRows({ items }: TransferData): DetailRow[] {
	if (!items.length) return [{ originalRemarks: 'Found no matching records' }];
	const rows: DetailRow[] = [];
	for (const it of items) {
		const { date, district, map, parcel, book, page, characterOfInterestConveyed, originalQuantity } = it;
		rows.push(
			{ date, district, map, parcel, book, page, characterOfInterestConveyed, originalQuantity },
			{ partConveyed: it.partConveyed, exceptionsAndReservations: it.exceptionsAndReservations },
			{ originalRemarks: it.originalRemarks },
			{ party: 'Grantors:' },
			...it.grantors.map((name) => ({ party: `     ${name}` })),
			{ party: 'Grantees:' },
			...it.grantees.map((name) => ({ party: `     ${name}` })),
			{ divider: DIVIDER },
		);
	}
	return rows;
}

export async function renderTransferPdf(data: TransferData): Promise<Uint8Array> {
	const { header } = data;
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	return renderFixedSectionReport({
		title: data.title,
		layout,
		rows: detailRows(data),
		header(section) {
			// TODO(layout): lblTitle / lblRange have no text-align in the designer (left-aligned at 3.178).
			section.text({ left: 3.178, top: 0.125, width: 3.739, height: 0.2, face: 'bold' }, data.title);
			section.text({ left: 3.178, top: 0.325, width: 3.739, height: 0.2, size: 8 }, header.rangeLine);
			for (const { label, left, top, width } of headings) section.text({ left, top, width, height: 0.1308751, size: 8 }, label);
			section.horizontalLine(0.031, 0.918, 13.11475, 1);
			section.text({ left: 8.632, top: 0.125, width: 2.482, height: 0.2, size: 8.25, face: 'italic', align: 'right' }, `Printed ${printed}`);
		},
		detail(section, row) {
			for (const { field, box } of detailControls) section.text(box, row[field] ?? '');
		},
		footer(section, numbering) {
			section.text({ left: 3.761, top: 0.05, width: 2.937, height: 0.2 }, formatReportPageNumber(numbering));
		},
	});
}
