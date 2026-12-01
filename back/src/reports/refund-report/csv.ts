/** DRAFT. CSV with the same columns as the PDF. */
import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { RefundData } from './build';

const COLUMNS = ['Receipt Number', 'Refund Name', 'Refund Address', 'Refund Amount', 'Payment Type', 'Receipt Amount'];

export function renderRefundCsv({ header, lines, noRecords }: RefundData): string {
	const rows: CsvValue[][] = noRecords
		? [['No records found.']]
		: lines.map((l) => [l.receiptNumber, l.sendTo, l.address, l.refundAmount, l.paymentType, l.receiptTotal]);
	return toCsv([...csvHeaderRows(header), COLUMNS, ...rows]);
}
