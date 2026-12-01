import type { ReportHeader } from '../framework';

export type CsvValue = string | number | null | undefined;

function escape(value: CsvValue): string {
	const s = value == null ? '' : String(value);
	return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** RFC 4180 CSV: CRLF line endings, fields quoted only when needed. */
export function toCsv(rows: CsvValue[][]): string {
	return rows.map((row) => row.map(escape).join(',')).join('\r\n') + '\r\n';
}

/** The title block every report CSV starts with: title, register, county, range, blank line. */
export function csvHeaderRows(header: ReportHeader): CsvValue[][] {
	return [[header.title], [header.registerLine], [header.countyLine], [header.rangeLine], []];
}
