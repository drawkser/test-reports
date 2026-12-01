/** Copies Automation Fund: CSV with the same content as the PDF (title block, column headings, lines, totals). */
import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { AutomationCopiesData, AutomationCopiesLine } from './build';
import { COLUMNS } from './pdf';

const cells = (line: AutomationCopiesLine): CsvValue[] => COLUMNS.map((column) => line[column.field]);

export function renderAutomationCopiesCsv({ header, lines, totals }: AutomationCopiesData): string {
	const footer: CsvValue[][] = lines.length ? (totals ? [[], cells(totals)] : []) : [['No records found.']];
	return toCsv([...csvHeaderRows(header), COLUMNS.map((column) => column.label), ...lines.map(cells), ...footer]);
}
