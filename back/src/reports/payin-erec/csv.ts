/** Pay In Erecording: CSV with the same content as the PDF (title block, column headings, lines, totals). */
import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { PayinErecData, PayinErecLine } from './build';
import { COLUMNS } from './pdf';

const cells = (line: PayinErecLine): CsvValue[] => COLUMNS.map((column) => line[column.field]);

export function renderPayinErecCsv({ header, lines, totals }: PayinErecData): string {
	const footer: CsvValue[][] = lines.length ? (totals ? [[], cells(totals)] : []) : [['No records found.']];
	return toCsv([...csvHeaderRows(header), COLUMNS.map((column) => column.label), ...lines.map(cells), ...footer]);
}
