import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { LandTransferData } from './build';

const COLUMNS = ['Document Number', 'Book', 'Page', 'Receipt Number', 'Land Transfer Fee', 'Excise Tax'];

/** Same content as the PDF: title block, column headings, one row per item, then totals (or "No matching records."). */
export function renderLandTransferCsv({ header, lines, totals }: LandTransferData): string {
	const itemRows: CsvValue[][] = lines.map((l) => [l.docNo, l.book, l.page, l.receiptNumber, l.landTransferFee, l.exciseTax]);
	const footer: CsvValue[][] = lines.length
		? [[], ['', '', '', 'Total', totals.landTransferFee, totals.exciseTax]]
		: [['No matching records.']];
	return toCsv([...csvHeaderRows(header), COLUMNS, ...itemRows, ...footer]);
}
