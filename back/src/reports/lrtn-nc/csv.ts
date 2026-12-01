/** TN Notice of Completion Report: CSV with the same content as the PDF (title block, column headings, lines, totals). */
import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { LrtnNcData, LrtnNcLine } from './build';
import { COLUMNS } from './pdf';

const cells = (line: LrtnNcLine): CsvValue[] => COLUMNS.map((column) => line[column.field]);

export function renderLrtnNcCsv({ header, lines, totals }: LrtnNcData): string {
	const footer: CsvValue[][] = lines.length ? (totals ? [[], cells(totals)] : []) : [['No records found.']];
	return toCsv([...csvHeaderRows(header), COLUMNS.map((column) => column.label), ...lines.map(cells), ...footer]);
}
