import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { LandInstrumentData } from './build';

const COLUMNS = ['Doc #', 'Grantor', 'Grantee', 'Date', 'Book', 'Page', 'Kind', 'Description', 'Amount'];

export function renderLandInstrumentCsv({ header, lines, total }: LandInstrumentData): string {
	const lineRows: CsvValue[][] = lines.map((l) => [l.docNo, l.grantor, l.grantee, l.date, l.book, l.page, l.kind, l.description, l.amount]);
	const footer: CsvValue[][] = lines.length ? [[], ['', '', '', '', '', '', '', 'Total:', total]] : [['', 'No matching records.']];
	return toCsv([...csvHeaderRows(header), COLUMNS, ...lineRows, ...footer]);
}
