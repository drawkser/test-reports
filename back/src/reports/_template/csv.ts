/** TEMPLATE. CSV with the same content as the PDF: title block, column headings, lines, totals. */
import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { TemplateData } from './build';

const COLUMNS = ['Receipt Number', 'Receipt Date', 'Total'];

export function renderTemplateCsv({ header, lines, grandTotal }: TemplateData): string {
	const lineRows: CsvValue[][] = lines.map((l) => [l.receiptNumber, l.receiptDate, l.total]);
	const footer: CsvValue[][] = lines.length ? [[], ['', 'Total:', grandTotal]] : [['No records found.']];
	return toCsv([...csvHeaderRows(header), COLUMNS, ...lineRows, ...footer]);
}
