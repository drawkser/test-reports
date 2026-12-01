/**
 * Print Check Leader Page PDF: one letter-portrait page (legacy sends CheckLeaderPage.png to the portrait
 * report printer).
 * TODO(layout): draw the QR code encoding `qrText` (legacy QR engine image). pdf-lib has no QR encoder: add a
 *   small QR library or ship a pre-rendered image; until then the page prints the payload as text.
 */
import { renderFixedSectionReport } from '../shared/pdf/activeReportsLayout';
import type { CheckLeaderData } from './build';

const layout = {
	width: 8.5,
	height: 11,
	margins: { top: 0.5, bottom: 0.5, left: 0.5, right: 0.5 },
	printWidth: 7.5,
	headerHeight: 0.5,
	detailHeight: 1,
	footerHeight: 0.25,
};

export async function renderCheckLeaderPdf({ header, qrText }: CheckLeaderData): Promise<Uint8Array> {
	return renderFixedSectionReport({
		title: header.title,
		layout,
		rows: [qrText],
		header() {},
		detail(section, text) {
			section.text({ left: 0, top: 3, width: 7.5, height: 0.5, size: 24, face: 'bold', align: 'center' }, text);
		},
		footer() {},
	});
}
