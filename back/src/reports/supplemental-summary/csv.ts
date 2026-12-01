/** DRAFT. CSV with the same columns as the PDF. */
import { csvHeaderRows, toCsv } from '../shared/csv';
import type { SupplementalSummaryData } from './build';
import { COLUMNS } from './pdf';

export function renderSupplementalSummaryCsv({ header, lines }: SupplementalSummaryData): string {
	const rows = lines.map((line) => COLUMNS.map((c) => line[c.field]));
	return toCsv([...csvHeaderRows(header), COLUMNS.map((c) => c.label), ...(rows.length ? rows : [['No records found.']])]);
}
