/**
 * Ledger Summary PDF: legacy ADRLedgerSummaryReport layout (positions in inches from
 * ADRLedgerSummaryReport.Designer.vb; page settings from CLedgerReportSummary.vb Generate(), which also sets the
 * Detail height to 0.1" and lets it grow to the controls' 0.198"). Shared with ledger-summary-rollup, which
 * shows "Category" instead of "Date" in the first heading.
 * TODO(layout): WV counties use ADRLedgerSummaryReportWV (14 fee columns); only the 11-column layout is ported.
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type SectionCanvas,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { LedgerSummaryData, SummaryLine } from './build';

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13.57,
	headerHeight: 1.22925,
	detailHeight: 0.1980834,
	footerHeight: 0.25, // ActiveReports' default when the designer omits Height.
};

const subtitleBox = { left: 4.822, width: 4.24, height: 0.166, size: 8.25, align: 'center' } as const;
const filterBox = { left: 9.625, width: 3.208, height: 0.1982084, size: 8.25, face: 'bold', align: 'center' } as const;

/** txtFee1..txtFee11 (and the FeeL1..FeeL11 headings at the same positions). */
const FEE_LEFTS = [5.177, 5.931, 6.683, 7.435, 8.224, 8.981, 9.733001, 10.485, 11.258, 11.958, 12.713];
const cell = { top: 0, height: 0.198, size: 10 };
const box = (left: number, width: number, extra: Partial<TextBox> = {}): TextBox => ({ ...cell, left, width, ...extra });

const genericHeader = box(0.8, 2.114, { size: 9.75, face: 'bold' });

function drawFees(section: SectionCanvas, fees: string[], heading = false) {
	fees.slice(0, FEE_LEFTS.length).forEach((text, i) => {
		section.text(box(FEE_LEFTS[i], 0.8, heading ? { size: 9.75, face: 'bold' } : {}), text);
	});
}

/** Draws one recordset row into the shared Detail band. */
function drawLine(section: SectionCanvas, line: SummaryLine) {
	switch (line.kind) {
		case 'category':
			section.text(box(0.063, 2.042, { size: 9.75, face: 'bold' }), line.book);
			drawFees(section, line.feeLabels, true);
			return;
		case 'item':
			section.text(box(0.063, 1.25), line.date);
			section.text(box(0.8, 2.25), line.code);
			section.text(box(1.85, 2, { size: 9 }), line.name);
			section.text(box(3.85, 1), line.count);
			section.text(box(4.376, 0.917), line.lineTotal);
			drawFees(section, line.fees);
			return;
		case 'totals':
			section.text(genericHeader, line.label);
			section.text(box(3.85, 1), line.count);
			section.text(box(4.376, 0.917), line.lineTotal);
			drawFees(section, line.fees);
			return;
		case 'reportTotals':
			section.text(genericHeader, 'Report Totals');
			section.text(box(3.427, 0.9), line.count);
			section.text(box(4.376, 0.917), line.lineTotal);
			return;
		case 'grandTotal':
			section.text(box(0.8, 2.25), line.label);
			section.text(box(3.427, 0.9), line.amount);
			return;
		case 'blank':
			return;
	}
}

export async function renderLedgerSummaryPdf(data: LedgerSummaryData): Promise<Uint8Array> {
	const { header } = data;
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	const rows = data.noRecords ? [null] : data.lines;
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows,
		header(section) {
			// Generate() sets lblTitle to "Ledger Summary Report" or "Ledger Summary Report - Roll-up".
			const title = data.rollup ? 'Ledger Summary Report - Roll-up' : 'Ledger Summary Report';
			section.text({ left: 4.822, top: 0.104, width: 4.24, height: 0.26, size: 15.75, align: 'center' }, title);
			section.text({ ...subtitleBox, top: 0.38, height: 0.197, face: 'bold' }, header.registerLine);
			section.text({ ...subtitleBox, top: 0.577, face: 'bold' }, header.countyLine);
			section.text({ ...subtitleBox, top: 0.743 }, header.rangeLine);
			section.text({ ...filterBox, top: 0.513 }, data.departmentLine);
			section.text({ ...filterBox, top: 0.711 }, data.locationLine);
			const heading = { top: 1.031, width: 1.698, height: 0.198, size: 12, face: 'bold' } as const;
			section.text({ ...heading, left: 0.063 }, data.rollup ? 'Category' : 'Date');
			section.text({ ...heading, left: 1.417 }, 'Receipt Code');
			section.text({ ...heading, left: 3.427 }, 'Count');
			section.text({ ...heading, left: 4.376 }, 'Total');
			section.horizontalLine(0, 1.229, 13.23883, 1);
			section.text({ left: 10.583, top: 0.18, width: 2.76, height: 0.2, size: 8.25, face: 'italic', align: 'right' }, `Printed ${printed}`);
		},
		detail(section, line) {
			if (line) drawLine(section, line);
			else section.text(box(0.063, 2.042, { size: 9.75, face: 'bold' }), 'No records found');
		},
		footer(section, numbering) {
			section.text({ left: 5.537, top: 0, width: 2.687, height: 0.2, size: 8.25, align: 'center' }, formatReportPageNumber(numbering));
		},
	});
}
