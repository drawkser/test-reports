/** Additional Index Amount: CSV with the same content as the PDF (title block, column headings, lines, totals). */
import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { IndexAmountData, IndexAmountLine } from './build';
import { COLUMNS } from './pdf';

const cells = (line: IndexAmountLine): CsvValue[] => COLUMNS.map((column) => line[column.field]);

export function renderIndexAmountCsv({ header, lines, totals }: IndexAmountData): string {
	const footer: CsvValue[][] = lines.length ? (totals ? [[], cells(totals)] : []) : [['No records found.']];
	return toCsv([...csvHeaderRows(header), COLUMNS.map((column) => column.label), ...lines.map(cells), ...footer]);
}
