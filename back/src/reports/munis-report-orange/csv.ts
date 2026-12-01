/** DRAFT. CSV with the same columns as the PDF (legacy saved the raw result table as RODDeposit<yyyymmdd>.xls/.csv). */
import { csvHeaderRows, toCsv } from '../shared/csv';
import type { MunisReportOrangeData } from './build';
import { COLUMNS } from './pdf';

export function renderMunisReportOrangeCsv({ header, lines }: MunisReportOrangeData): string {
	const rows = lines.map((line) => COLUMNS.map((c) => line[c.field]));
	return toCsv([...csvHeaderRows(header), COLUMNS.map((c) => c.label), ...(rows.length ? rows : [['No records found.']])]);
}
