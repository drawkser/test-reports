/** Rejection Report: CSV with the same content as the PDF (title block, column headings, lines). */
import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { RejectionsData, RejectionsLine } from './build';
import { COLUMNS } from './pdf';

const cells = (line: RejectionsLine): CsvValue[] => COLUMNS.map((column) => line[column.field]);

export function renderRejectionsCsv({ header, lines }: RejectionsData): string {
	const footer: CsvValue[][] = lines.length ? [] : [['No records found.']];
	return toCsv([...csvHeaderRows(header), COLUMNS.map((column) => column.label), ...lines.map(cells), ...footer]);
}
