/**
 * Index Audit Report PDF: legacy ADRIndexWorkAuditReport layout (positions in inches from
 * ADRIndexWorkAuditReport.Designer.vb). This layout has no county lines: title, "Printed: date" and the period.
 * TODO(layout): page settings are not set by CLedgerIndexWorkAuditReport.vb (printer default); legal landscape
 *   with the usual ledger margins is assumed because the designer's PrintWidth is 13".
 * TODO(layout): legacy groups by day with a 0.27" GroupHeader1 (date + rule) and a GroupFooter2 rule, and the
 *   Detail grows to fit the multi-line change audit; here the day header and each audit line are fixed rows.
 * TODO(params): legacy hides the Rekeyed By / Reviewed By columns unless the WorkflowRekeying / WorkflowReview
 *   features are enabled; both always print here.
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
	type TextBox,
} from '../shared/pdf/activeReportsLayout';
import type { IndexWorkAuditData, IndexWorkLine } from './build';

type DetailRow = Partial<Omit<IndexWorkLine, 'changeAudit'> & { date: string; edit: string; noRecords: string }>;

const layout = {
	width: 14,
	height: 8.5,
	margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
	printWidth: 13,
	headerHeight: 0.4479167,
	detailHeight: 0.1666667,
	footerHeight: 0.25, // ActiveReports' default when the designer omits Height.
};

const headings: ReadonlyArray<{ label: string; left: number; width: number }> = [
	{ label: 'Doc No', left: 1.4375, width: 1.625 },
	{ label: 'Indexed By', left: 2.875, width: 1 },
	{ label: 'Rekeyed By', left: 4.9375, width: 1.125 },
	{ label: 'Reviewed By', left: 7.125, width: 1.125 },
	{ label: 'Edits', left: 9.1875, width: 1.125 },
];

const cell = { top: 0, height: 0.125, size: 8.5 };
const detailControls: ReadonlyArray<{ field: keyof DetailRow; box: TextBox }> = [
	{ field: 'date', box: { ...cell, left: 1.375, width: 0.75, face: 'bold' } },
	{ field: 'docNo', box: { ...cell, left: 1.4375, width: 1.375 } },
	{ field: 'indexer', box: { ...cell, left: 2.875, width: 1.875 } },
	{ field: 'noRecords', box: { ...cell, left: 2.875, width: 1.875 } },
	{ field: 'rekeyer', box: { ...cell, left: 4.9375, width: 1.875 } },
	{ field: 'reviewer', box: { ...cell, left: 7.125, width: 1.875 } },
	{ field: 'edit', box: { ...cell, left: 9.1875, width: 3.5 } },
];

/** Day header, then per document its line and any further change-audit lines. */
function detailRows({ days }: IndexWorkAuditData): DetailRow[] {
	if (!days.length) return [{ noRecords: 'No records found.' }];
	const rows: DetailRow[] = [];
	for (const day of days) {
		rows.push({ date: day.date });
		for (const { changeAudit, ...line } of day.lines) {
			rows.push({ ...line, edit: changeAudit[0] }, ...changeAudit.slice(1).map((edit) => ({ edit })));
		}
	}
	return rows;
}

export async function renderIndexWorkAuditPdf(data: IndexWorkAuditData): Promise<Uint8Array> {
	const { header } = data;
	// Legacy lblDate = Format(Now, "mm/dd/yyyy").
	const printedDate = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE).slice(0, 10);
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: detailRows(data),
		header(section) {
			section.text({ left: 4.625, top: 0, width: 3.8125, height: 0.1875, size: 12, face: 'bold', align: 'center' }, header.title);
			section.text({ left: 1.4375, top: 0, width: 0.75, height: 0.187, size: 9 }, 'Printed:');
			section.text({ left: 1.9375, top: 0, width: 1.5315, height: 0.187, size: 9 }, printedDate);
			section.text({ left: 10.115, top: 0, width: 1.4375, height: 0.1875, size: 9 }, header.rangeLine);
			for (const { label, left, width } of headings) {
				section.text({ left, top: 0.25, width, height: 0.1875, size: 8.5, face: 'bold' }, label);
			}
			section.horizontalLine(1.375, 0.4375, 11.525, 1);
		},
		detail(section, row) {
			for (const { field, box } of detailControls) section.text(box, row[field] ?? '');
		},
		footer(section, numbering) {
			// TODO(layout): legacy prints "Page:" and a running page count field (no "of N").
			section.text({ left: 5.875, top: 0, width: 1.375, height: 0.2, size: 9 }, formatReportPageNumber(numbering));
		},
	});
}
