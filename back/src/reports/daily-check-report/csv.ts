import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { DailyCheckData } from './build';

const COLUMNS = ['Receipt Date', 'Receipt Number', 'From', 'Line 1', 'Line 2', 'Check Number', 'Amount'];

/** Same content as the PDF, but every check row repeats its receipt columns and date. */
export function renderDailyCheckCsv({ header, days, reportTotal, noRecords }: DailyCheckData): string {
	const rows: CsvValue[][] = [...csvHeaderRows(header), COLUMNS];
	for (const day of days) {
		for (const c of day.checks) {
			rows.push([c.receiptDate, c.receiptNumber, c.payer, c.line1, c.line2, c.checkNumber, c.amount]);
		}
		if (day.total !== null) rows.push([], ['', '', '', '', '', `${day.day} Total:`, day.total], []);
	}
	if (noRecords) rows.push(['', '', 'No records found.']);
	else rows.push([], ['Report Total:', '', '', '', '', '', reportTotal]);
	return toCsv(rows);
}
