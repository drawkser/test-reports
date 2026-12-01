/**
 * Search Results Printout PDF: there is no legacy layout (search printouts used search-specific layouts such
 * as ADRVRSearch). TODO(layout): only needed if the business keeps this entry; otherwise delete the folder.
 */
import {
	formatReportPageNumber,
	formatReportRunDateTime,
	REPORT_TIME_ZONE,
	renderFixedSectionReport,
} from '../shared/pdf/activeReportsLayout';
import type { SearchResultsData } from './build';

const layout = {
	width: 8.5,
	height: 11,
	margins: { top: 0.5, bottom: 0.5, left: 0.5, right: 0.5 },
	printWidth: 7.5,
	headerHeight: 0.75,
	detailHeight: 0.2,
	footerHeight: 0.25,
};

export async function renderSearchResultsPdf({ header, lines }: SearchResultsData): Promise<Uint8Array> {
	const printed = formatReportRunDateTime(header.printedAt, REPORT_TIME_ZONE);
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: lines.length ? lines : ['No records found.'],
		header(section) {
			section.text({ left: 0, top: 0, width: 7.5, height: 0.3, size: 14, face: 'bold', align: 'center' }, header.title);
			section.text({ left: 0, top: 0.35, width: 7.5, height: 0.2, size: 8.25, face: 'italic', align: 'right' }, `Printed ${printed}`);
		},
		detail(section, line) {
			section.text({ left: 0, top: 0, width: 7.5, height: 0.2, size: 9 }, line);
		},
		footer(section, numbering) {
			section.text({ left: 0, top: 0, width: 7.5, height: 0.2, size: 8.25, align: 'center' }, formatReportPageNumber(numbering));
		},
	});
}
