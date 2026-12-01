import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { AchTransferData } from './build';

const COLUMNS = ['Date', 'Receipt #', 'Vendor Name', 'Amount', 'From', 'Line 1', 'Instr Type', 'Book', 'Page', 'Time'];

/**
 * Same content as the PDF. Every item row repeats its date and receipt columns so it can be filtered on
 * its own, EXCEPT Amount: the receipt's ACH amount appears only on its first item row, so summing the
 * column gives the report total instead of over-counting multi-item receipts.
 */
export function renderAchTransferCsv({ header, days, reportTotal, vendorReportTotals, noRecords }: AchTransferData): string {
	const rows: CsvValue[][] = [...csvHeaderRows(header), COLUMNS];
	if (noRecords) {
		rows.push(['', '', 'No ACH records found.']);
		return toCsv(rows);
	}
	for (const day of days) {
		for (const l of day.lines) {
			rows.push([
				l.receiptDate,
				l.receiptNumber,
				l.vendor,
				l.firstOfReceipt ? l.amount : '',
				l.payer,
				l.line1,
				l.instrType,
				l.book,
				l.page,
				l.time,
			]);
		}
		rows.push([], ['', '', `${day.day} Total:`, day.total]);
		for (const v of day.vendorTotals) rows.push(['', '', v.label, v.amount]);
		rows.push([]);
	}
	rows.push([], ['', '', 'Report Total:', reportTotal]);
	for (const v of vendorReportTotals) rows.push(['', '', v.label, v.amount]);
	return toCsv(rows);
}
