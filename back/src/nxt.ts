import { createConnection, type Connection } from "mysql2/promise";

// Opens a short-lived connection to the NXT MySQL database, runs `fn`, then closes it.
export async function withNxt<T>(env: Env, fn: (conn: Connection) => Promise<T>): Promise<T> {
	const conn = await createConnection({
		host: env.MYSQL_HOST,
		port: Number(env.MYSQL_PORT || 3306),
		user: env.MYSQL_USER,
		password: env.MYSQL_PASSWORD,
		database: env.MYSQL_DATABASE,
		connectTimeout: 10_000,
		disableEval: true, // required on Workers (no eval)
		dateStrings: true, // keep DATETIME values as-is, no timezone conversion
		decimalNumbers: false, // DECIMAL columns come back as exact strings
	});
	try {
		return await fn(conn);
	} finally {
		await conn.end().catch(() => {});
	}
}
