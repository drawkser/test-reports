import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import { DETAIL_FIELDS, type LedgerDetailData } from './build';

/** CSV headings for the legacy recordset fields, in DETAIL_FIELDS order. */
const COLUMNS = [
	'Section', 'Break', 'Receipt #', 'Date', 'Received By', 'From', 'Line 1', 'Line 2',
	'Code', 'Time', 'Book', 'Page', 'Instr #', 'Line Total', 'Fees', 'Totals', 'Total Amount', 'Fee Category',
	'Cash', 'Check', 'ACH', 'Card', 'Escrow', 'Change', 'Receipt Total', 'Check Amount', 'Card Amount', 'Check/Card #',
];

/** One CSV row per printed row (same content as the PDF; the section-break rows are left out). */
export function renderLedgerDetailCsv({ header, lines, departmentLine, locationLine }: LedgerDetailData): string {
	const filters: CsvValue[][] = departmentLine || locationLine ? [[departmentLine], [locationLine], []] : [];
	const body: CsvValue[][] = lines.filter((l) => !l.sectionBreak).map((l) => DETAIL_FIELDS.map((f) => l[f] ?? ''));
	return toCsv([...csvHeaderRows(header), ...filters, COLUMNS, ...body]);
}
