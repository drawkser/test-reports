/** Fee Distribution Card Payments: CSV with the same content as the PDF (title block, column headings, lines, totals). */
import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { FeedistributionCardData, FeedistributionCardLine } from './build';
import { COLUMNS } from './pdf';

const cells = (line: FeedistributionCardLine): CsvValue[] => COLUMNS.map((column) => line[column.field]);

export function renderFeedistributionCardCsv({ header, lines, totals }: FeedistributionCardData): string {
	const footer: CsvValue[][] = lines.length ? (totals ? [[], cells(totals)] : []) : [['No records found.']];
	return toCsv([...csvHeaderRows(header), COLUMNS.map((column) => column.label), ...lines.map(cells), ...footer]);
}
