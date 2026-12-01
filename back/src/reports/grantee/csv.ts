import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { GranteeData, GranteeLine } from './build';

const COLUMNS = [
	'Grantee', 'Short Grantor', 'Kind of Instrument', 'Doc Tax', 'Book', 'Page', 'No. of Pages', 'Date Recorded',
	'Clerk Fee', 'PD or Other', 'Postage', 'State Fee', 'Doc Storage Fee', 'Housing Tr Fund',
];

function row(line: GranteeLine): CsvValue[] {
	switch (line.kind) {
		case 'item':
			return [line.grantee, line.shortGrantor, line.instrument, line.tax, line.book, line.pages, line.pageCount,
				line.date, line.clerkFee, line.pd, line.postage, line.stateFee, line.archive, line.housing];
		case 'bookHeader':
			return [line.text];
		case 'total':
			return [line.label.trim(), '', '', line.tax, '', '', '', '', line.clerkFee, '', line.postage, line.stateFee, line.archive, line.housing];
		case 'blank':
			return [];
	}
}

/** Same rows as the PDF (shared with grantee-pike-booktype-filter). */
export function renderGranteeCsv({ header, lines }: GranteeData): string {
	return toCsv([...csvHeaderRows(header), COLUMNS, ...lines.map(row)]);
}
