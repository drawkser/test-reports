/** All Changes: CSV with the same content as the PDF (title block, column headings, lines). */
import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { AllchangesData, AllchangesLine } from './build';
import { COLUMNS } from './pdf';

const cells = (line: AllchangesLine): CsvValue[] => COLUMNS.map((column) => line[column.field]);

export function renderAllchangesCsv({ header, lines }: AllchangesData): string {
	const footer: CsvValue[][] = lines.length ? [] : [['No records found.']];
	return toCsv([...csvHeaderRows(header), COLUMNS.map((column) => column.label), ...lines.map(cells), ...footer]);
}
