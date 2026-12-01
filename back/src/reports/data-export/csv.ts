import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { DataExportData } from './build';

const COLUMNS = ['Date', 'Export Type', 'Description', 'Output Location', 'User'];

export function renderDataExportCsv({ header, lines }: DataExportData): string {
	const rows: CsvValue[][] = lines.map((l) => [l.date, l.exportType, l.description, l.outputLocation, l.username]);
	return toCsv([...csvHeaderRows(header), COLUMNS, ...(rows.length ? rows : [['No matching records.']])]);
}
