export type CsvValue = string | number | null | undefined;

function escape(value: CsvValue): string {
	const s = value == null ? "" : String(value);
	return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: CsvValue[][]): string {
	return rows.map((row) => row.map(escape).join(",")).join("\r\n") + "\r\n";
}
