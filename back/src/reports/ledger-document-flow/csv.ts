/** DRAFT. CSV with the same columns as the PDF. */
import { csvHeaderRows, toCsv } from '../shared/csv';
import type { LedgerDocumentFlowData } from './build';
import { COLUMNS } from './pdf';

export function renderLedgerDocumentFlowCsv({ header, lines }: LedgerDocumentFlowData): string {
	const rows = lines.map((line) => COLUMNS.map((c) => line[c.field]));
	return toCsv([...csvHeaderRows(header), COLUMNS.map((c) => c.label), ...(rows.length ? rows : [['No records found.']])]);
}
