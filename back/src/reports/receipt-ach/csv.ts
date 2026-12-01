import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { DailyAchData } from './build';

const COLUMNS = ['Date', 'Receipt #', 'Vendor Name', 'Amount'];

/** Same content as the PDF, but every receipt row repeats its date. Totals sit in the Vendor/Amount columns. */
export function renderDailyAchCsv({ header, days, reportTotal, vendorReportTotals, noRecords }: DailyAchData): string {
	const rows: CsvValue[][] = [...csvHeaderRows(header), COLUMNS];
	if (noRecords) {
		rows.push(['', '', 'No ACH records found.']);
		return toCsv(rows);
	}
	for (const day of days) {
		for (const r of day.receipts) rows.push([r.receiptDate, r.receiptNumber, r.vendor, r.amount]);
		rows.push([], ['', '', `${day.day} Total:`, day.total]);
		for (const v of day.vendorTotals) rows.push(['', '', v.label, v.amount]);
		rows.push([]);
	}
	rows.push([], ['', '', 'Report Total:', reportTotal]);
	for (const v of vendorReportTotals) rows.push(['', '', v.label, v.amount]);
	return toCsv(rows);
}
