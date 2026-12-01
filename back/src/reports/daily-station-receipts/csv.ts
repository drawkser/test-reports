import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { DailyReceiptsData, DailyReceiptTotals } from './build';

const COLUMNS = [
	'Workstation/ Personnel', 'Entry Time', 'Receipt #', 'Customer Name', '# of Checks',
	'Check Amount', 'Cash Amount', 'ACH Amt', 'Card Amt', 'Escrow Act Amt',
];

const totalRow = (t: DailyReceiptTotals): CsvValue[] =>
	['', '', '', t.label, t.checkCount, t.checkAmount, t.cashAmount, t.achAmount, t.cardAmount, t.escrowAmount];

/** Same content as the PDF; every receipt row repeats its group name. Shared with daily-personnel-receipts. */
export function renderDailyReceiptsCsv(data: DailyReceiptsData): string {
	const { header, groups, combined, departmentLine, locationLine } = data;
	const rows: CsvValue[][] = [...csvHeaderRows(header)];
	if (departmentLine || locationLine) rows.push([departmentLine], [locationLine], []);
	rows.push(COLUMNS);
	if (!groups.length) return toCsv([...rows, ['No records found']]);
	for (const g of groups) {
		for (const l of g.lines) {
			rows.push([g.name, l.entryTime, l.receiptNumber, l.customer, l.checkCount, l.checkAmount, l.cashAmount, l.achAmount, l.cardAmount, l.escrowAmount]);
		}
		rows.push(totalRow(g.total), []);
	}
	rows.push(totalRow(combined));
	return toCsv(rows);
}
