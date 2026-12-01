/** DRAFT. CSV with the same content as the PDF: receipts per drawer, drawer totals, combined totals. */
import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { CashDrawerData, CashDrawerTotals } from './build';

const COLUMNS = ['Cash Drawer', 'Entry Time', 'Receipt #', 'Customer Name', '# of Checks', 'Check Amount', 'Cash Amount', 'ACH Amt', 'Card Amt', 'Escrow Act Amt'];

const totalRow = (t: CashDrawerTotals): CsvValue[] => ['', '', '', t.label.trim(), t.checkCount, t.check, t.cash, t.ach, t.payAccount, t.escrow];

export function renderCashDrawerCsv({ header, groups, combined }: CashDrawerData): string {
	const rows: CsvValue[][] = groups.flatMap((g) => [
		...g.lines.map((l) => [g.drawer, l.entryTime, l.receiptNumber, l.customerName, l.checkCount, l.check, l.cash, l.ach, l.payAccount, l.escrow]),
		totalRow(g.total),
	]);
	if (!groups.length) rows.push(['No records found']);
	return toCsv([...csvHeaderRows(header), COLUMNS, ...rows, [], totalRow(combined)]);
}
