import { createConnection, type Connection } from "mysql2/promise";

type Check = { ok: boolean };

async function checkD1(db: D1Database): Promise<Check> {
	try {
		await db.prepare("SELECT 1").first();
		return { ok: true };
	} catch (err) {
		console.error("D1 health check failed", err);
		return { ok: false };
	}
}

async function checkMySQL(env: Env): Promise<Check> {
	let conn: Connection | undefined;
	try {
		conn = await createConnection({
			host: env.MYSQL_HOST,
			port: Number(env.MYSQL_PORT),
			user: env.MYSQL_USER,
			password: env.MYSQL_PASSWORD,
			database: env.MYSQL_DATABASE,
			connectTimeout: 5000,
			disableEval: true, // required on Workers (no eval)
		});
		await conn.query("SELECT 1");
		return { ok: true };
	} catch (err) {
		console.error("MySQL health check failed", err);
		return { ok: false };
	} finally {
		await conn?.end().catch(() => {});
	}
}

function corsHeaders(env: Env): HeadersInit {
	return {
		"Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
		"Access-Control-Allow-Methods": "GET, OPTIONS",
		"Access-Control-Allow-Headers": "Content-Type",
		Vary: "Origin",
	};
}

export default {
	async fetch(request, env): Promise<Response> {
		const { pathname } = new URL(request.url);

		if (request.method === "OPTIONS") {
			return new Response(null, { status: 204, headers: corsHeaders(env) });
		}

		if (pathname === "/health" && request.method === "GET") {
			const [d1, mysql] = await Promise.all([checkD1(env.DB), checkMySQL(env)]);
			const ok = d1.ok && mysql.ok;
			return Response.json(
				{ status: ok ? "ok" : "degraded", d1, mysql },
				{ status: ok ? 200 : 503, headers: corsHeaders(env) },
			);
		}

		return new Response("Not found", { status: 404, headers: corsHeaders(env) });
	},
} satisfies ExportedHandler<Env>;
