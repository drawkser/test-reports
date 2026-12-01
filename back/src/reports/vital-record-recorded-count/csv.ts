/** DRAFT. CSV with the same columns as the PDF. */
import { csvHeaderRows, toCsv } from '../shared/csv';
import type { VitalRecordRecordedCountData } from './build';
import { COLUMNS } from './pdf';

export function renderVitalRecordRecordedCountCsv({ header, lines }: VitalRecordRecordedCountData): string {
	const rows = lines.map((line) => COLUMNS.map((c) => line[c.field]));
	return toCsv([...csvHeaderRows(header), COLUMNS.map((c) => c.label), ...(rows.length ? rows : [['No records found.']])]);
}
