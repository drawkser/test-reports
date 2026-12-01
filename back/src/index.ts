import { withNxt } from "./nxt";
import * as dailyLandTransfer from "./reports/dailyLandTransferCollections";

type Click = {
	id: number;
	created_at: string;
	file_id: string;
	file_url: string;
};

const CSV_CONTENT_TYPE = "text/csv; charset=utf-8";

function corsHeaders(env: Env): Record<string, string> {
	return {
		"Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
		"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
		"Access-Control-Allow-Headers": "Content-Type",
		Vary: "Origin",
	};
}

function json(env: Env, body: unknown, status = 200): Response {
	return Response.json(body, { status, headers: corsHeaders(env) });
}

function fileUrl(request: Request, fileId: string): string {
	return `${new URL(request.url).origin}/files/${fileId}`;
}

async function check(name: string, fn: () => Promise<unknown>): Promise<{ ok: boolean }> {
	try {
		await fn();
		return { ok: true };
	} catch (err) {
		console.error(`${name} health check failed`, err);
		return { ok: false };
	}
}

async function health(env: Env): Promise<Response> {
	const [d1, nxt] = await Promise.all([
		check("D1", () => env.DB.prepare("SELECT 1").first()),
		check("NXT", () => withNxt(env, (conn) => conn.query("SELECT 1"))),
	]);
	const ok = d1.ok && nxt.ok;
	return json(env, { status: ok ? "ok" : "degraded", d1, nxt }, ok ? 200 : 503);
}

// Creates a click record and a CSV file in R2 describing it.
async function createClick(request: Request, env: Env): Promise<Response> {
	const fileId = crypto.randomUUID();
	const createdAt = new Date().toISOString();

	const click = await env.DB.prepare(
		"INSERT INTO clicks (created_at, file_id, file_url) VALUES (?, ?, ?) RETURNING *",
	)
		.bind(createdAt, fileId, fileUrl(request, fileId))
		.first<Click>();
	if (!click) throw new Error("Insert returned no row");

	const csv = `id,created_at,file_id\n${click.id},${click.created_at},${click.file_id}\n`;
	try {
		await env.FILES.put(`clicks/${fileId}.csv`, csv, {
			httpMetadata: { contentType: CSV_CONTENT_TYPE },
		});
	} catch (err) {
		// Don't leave a record pointing at a file that doesn't exist.
		await env.DB.prepare("DELETE FROM clicks WHERE id = ?").bind(click.id).run();
		throw err;
	}

	return json(env, click, 201);
}

// Generates the Daily Land Transfer Collections report from NXT, stores the CSV in R2.
async function createDailyLandTransferReport(request: Request, env: Env): Promise<Response> {
	const params = dailyLandTransfer.parseParams(await request.json().catch(() => null));
	if (typeof params === "string") return json(env, { error: params }, 400);

	const report = await withNxt(env, (conn) => dailyLandTransfer.generate(conn, params));

	const fileId = crypto.randomUUID();
	const key = `reports/${fileId}.csv`;
	await env.FILES.put(key, report.csv, {
		httpMetadata: { contentType: CSV_CONTENT_TYPE },
		customMetadata: { filename: report.filename },
	});

	try {
		const row = await env.DB.prepare(
			`INSERT INTO reports (report, params, created_at, file_id, file_url)
			 VALUES (?, ?, ?, ?, ?) RETURNING id, report, created_at, file_id, file_url`,
		)
			.bind(
				dailyLandTransfer.REPORT_ID,
				JSON.stringify(params),
				new Date().toISOString(),
				fileId,
				fileUrl(request, fileId),
			)
			.first();
		return json(env, { ...row, ...params, filename: report.filename, ...report.summary }, 201);
	} catch (err) {
		// Don't leave an orphaned file without a record.
		await env.FILES.delete(key).catch(() => {});
		throw err;
	}
}

// Downloads a stored file (click or report) by its file_id.
async function downloadFile(fileId: string, env: Env): Promise<Response> {
	const found = await env.DB.prepare(
		`SELECT 'clicks/' || file_id || '.csv' AS key FROM clicks WHERE file_id = ?1
		 UNION ALL
		 SELECT 'reports/' || file_id || '.csv' FROM reports WHERE file_id = ?1
		 LIMIT 1`,
	)
		.bind(fileId)
		.first<{ key: string }>();
	const object = found ? await env.FILES.get(found.key) : null;
	if (!object) return json(env, { error: "File not found" }, 404);

	const filename = object.customMetadata?.filename ?? `${fileId}.csv`;
	return new Response(object.body, {
		headers: {
			...corsHeaders(env),
			"Content-Type": object.httpMetadata?.contentType ?? "text/csv",
			"Content-Disposition": `attachment; filename="${filename}"`,
		},
	});
}

export default {
	async fetch(request, env): Promise<Response> {
		const { pathname } = new URL(request.url);
		const { method } = request;

		if (method === "OPTIONS") {
			return new Response(null, { status: 204, headers: corsHeaders(env) });
		}

		try {
			if (pathname === "/health" && method === "GET") return await health(env);
			if (pathname === "/clicks" && method === "POST") return await createClick(request, env);
			if (pathname === `/reports/${dailyLandTransfer.REPORT_ID}` && method === "POST") {
				return await createDailyLandTransferReport(request, env);
			}

			const file = pathname.match(/^\/files\/([^/]+)$/);
			if (file && method === "GET") return await downloadFile(decodeURIComponent(file[1]), env);

			return json(env, { error: "Not found" }, 404);
		} catch (err) {
			console.error(`${method} ${pathname} failed`, err);
			return json(env, { error: "Internal error" }, 500);
		}
	},
} satisfies ExportedHandler<Env>;
