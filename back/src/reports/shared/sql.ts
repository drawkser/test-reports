import type { Connection, RowDataPacket } from 'mysql2/promise';
import { assertRowLimit, MAX_REPORT_ROWS } from './params';

/** A value bound to one `?` placeholder. */
export type SqlValue = string | number | null;

/**
 * Removes `-- …`, `# …` and `/* … *\/` comments, leaving string literals and quoted identifiers intact.
 * Needed because mysql2 replaces every `?` it sees, including a `?` written inside a comment.
 */
export function stripSqlComments(sql: string): string {
	let out = '';
	let i = 0;
	while (i < sql.length) {
		const c = sql[i];
		const next = sql[i + 1];
		if (c === "'" || c === '"' || c === '`') {
			// Copy the quoted text as-is (a doubled quote is just two adjacent literals).
			let end = i + 1;
			while (end < sql.length && sql[end] !== c) end += sql[end] === '\\' ? 2 : 1;
			out += sql.slice(i, end + 1);
			i = end + 1;
		} else if ((c === '-' && next === '-' && /\s/.test(sql[i + 2] ?? ' ')) || c === '#') {
			while (i < sql.length && sql[i] !== '\n') i++; // keep the newline
		} else if (c === '/' && next === '*') {
			const end = sql.indexOf('*/', i + 2);
			i = end === -1 ? sql.length : end + 2;
			out += ' ';
		} else {
			out += c;
			i++;
		}
	}
	return out;
}

/**
 * The SQL actually sent to MySQL for a report's query.sql: comments removed, a trailing `;` dropped,
 * and `LIMIT MAX_REPORT_ROWS + 1` appended so the row cap is detected without loading everything.
 * (query.sql files must therefore not end with their own LIMIT.)
 */
export function executableSql(sql: string): string {
	const body = stripSqlComments(sql).trim().replace(/;$/, '').trimEnd();
	return `${body}\nLIMIT ${MAX_REPORT_ROWS + 1}`;
}

/**
 * Runs a report's query.sql with its `?` values (in order) and enforces the row cap.
 * Throws a clear error if the number of values doesn't match the number of `?` placeholders.
 */
export async function runReportQuery<Row>(conn: Connection, sql: string, values: SqlValue[]): Promise<Row[]> {
	const text = executableSql(sql);
	const placeholders = text.split('?').length - 1;
	if (placeholders !== values.length) {
		throw new Error(`query.sql has ${placeholders} ? placeholder(s) but ${values.length} value(s) were bound`);
	}
	const [rows] = await conn.query<RowDataPacket[]>(text, values);
	assertRowLimit(rows);
	return rows as Row[];
}
