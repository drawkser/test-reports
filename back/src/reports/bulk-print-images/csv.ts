/** Bulk Print Image List: CSV with the same content as the PDF (title block, column headings, lines, totals). */
import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { BulkPrintImagesData, BulkPrintImagesLine } from './build';
import { COLUMNS } from './pdf';

const cells = (line: BulkPrintImagesLine): CsvValue[] => COLUMNS.map((column) => line[column.field]);

export function renderBulkPrintImagesCsv({ header, lines, totals }: BulkPrintImagesData): string {
	const footer: CsvValue[][] = lines.length ? (totals ? [[], cells(totals)] : []) : [['No records found.']];
	return toCsv([...csvHeaderRows(header), COLUMNS.map((column) => column.label), ...lines.map(cells), ...footer]);
}
