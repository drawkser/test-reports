import { createConnection, type Connection } from "mysql2/promise";

const REQUIRED_VARS = ["MYSQL_HOST", "MYSQL_USER", "MYSQL_PASSWORD", "MYSQL_DATABASE"] as const;

export class MissingConfigError extends Error {
	code = "MISSING_CONFIG";
	constructor(public missing: string[]) {
		super(`Missing NXT database settings: ${missing.join(", ")}`);
	}
}

// Names (never values) of required settings that are empty or not set.
export function missingNxtConfig(env: Env): string[] {
	return REQUIRED_VARS.filter((name) => !env[name]?.trim());
}

// Opens a short-lived connection to the NXT MySQL database, runs `fn`, then closes it.
export async function withNxt<T>(env: Env, fn: (conn: Connection) => Promise<T>): Promise<T> {
	const missing = missingNxtConfig(env);
	if (missing.length > 0) throw new MissingConfigError(missing);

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
