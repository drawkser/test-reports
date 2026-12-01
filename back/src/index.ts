type Click = {
	id: number;
	created_at: string;
	file_id: string;
	file_url: string;
};

function fileKey(fileId: string): string {
	return `clicks/${fileId}.csv`;
}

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

async function health(env: Env): Promise<Response> {
	let d1 = { ok: true };
	try {
		await env.DB.prepare("SELECT 1").first();
	} catch (err) {
		console.error("D1 health check failed", err);
		d1 = { ok: false };
	}
	return json(env, { status: d1.ok ? "ok" : "degraded", d1 }, d1.ok ? 200 : 503);
}

// Creates a click record and a CSV file in R2 describing it.
async function createClick(request: Request, env: Env): Promise<Response> {
	const fileId = crypto.randomUUID();
	const createdAt = new Date().toISOString();
	const fileUrl = `${new URL(request.url).origin}/files/${fileId}`;

	const click = await env.DB.prepare(
		"INSERT INTO clicks (created_at, file_id, file_url) VALUES (?, ?, ?) RETURNING *",
	)
		.bind(createdAt, fileId, fileUrl)
		.first<Click>();
	if (!click) throw new Error("Insert returned no row");

	const csv = `id,created_at,file_id\n${click.id},${click.created_at},${click.file_id}\n`;
	try {
		await env.FILES.put(fileKey(fileId), csv, {
			httpMetadata: { contentType: "text/csv; charset=utf-8" },
		});
	} catch (err) {
		// Don't leave a record pointing at a file that doesn't exist.
		await env.DB.prepare("DELETE FROM clicks WHERE id = ?").bind(click.id).run();
		throw err;
	}

	return json(env, click, 201);
}

async function downloadFile(fileId: string, env: Env): Promise<Response> {
	const click = await env.DB.prepare("SELECT file_id FROM clicks WHERE file_id = ?")
		.bind(fileId)
		.first<Pick<Click, "file_id">>();
	const object = click ? await env.FILES.get(fileKey(click.file_id)) : null;
	if (!object) return json(env, { error: "File not found" }, 404);

	return new Response(object.body, {
		headers: {
			...corsHeaders(env),
			"Content-Type": object.httpMetadata?.contentType ?? "text/csv",
			"Content-Disposition": `attachment; filename="${fileId}.csv"`,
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

			const file = pathname.match(/^\/files\/([^/]+)$/);
			if (file && method === "GET") return await downloadFile(decodeURIComponent(file[1]), env);

			return json(env, { error: "Not found" }, 404);
		} catch (err) {
			console.error(`${method} ${pathname} failed`, err);
			return json(env, { error: "Internal error" }, 500);
		}
	},
} satisfies ExportedHandler<Env>;
