/** DRAFT. CSV with the same records as the PDF: transactions, daily totals, report total. */
import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { CreditCardData, CreditCardLine } from './build';

const COLUMNS = ['Receipt Number', 'From', 'Transaction Date', 'Bank Transfer Reference', 'Amount'];

/** Total records put their label in the From column and their amount in Amount. */
const cells = (l: CreditCardLine): CsvValue[] => [
	l.receiptNumber,
	l.from ?? l.totalLabel ?? l.reportTotalLabel,
	l.transactionDate,
	l.bankTransferReference,
	l.amount ?? l.totalAmount ?? l.reportTotalAmount,
];

export function renderCreditCardCsv({ header, lines }: CreditCardData): string {
	return toCsv([...csvHeaderRows(header), COLUMNS, ...lines.map(cells)]);
}
