/**
 * Authentication with existing NXT accounts.
 *
 * - Credentials are checked against NXT `Users.PasswordHash` (BCrypt, same as NXT's UserController.Login).
 * - On success we sign OUR OWN session token (JWT, HS256) — NXT's JWT key is not needed.
 * - The token lives in an HttpOnly cookie; the API is served same-origin under /api via the front Worker.
 * - Signing key: AUTH_SECRET if set, otherwise derived from MYSQL_PASSWORD (server-side secret already in Cloudflare).
 */
import bcrypt from "bcryptjs";
import type { RowDataPacket } from "mysql2/promise";
import { withNxt } from "./nxt";

export const SESSION_COOKIE = "rc_session";
export const SESSION_SECONDS = 8 * 60 * 60; // one workday

/** Max failed logins per username+IP in the window, to slow down password guessing. */
const MAX_FAILURES = 10;
const FAILURE_WINDOW_SECONDS = 15 * 60;

export interface SessionUser {
	id: number;
	username: string;
	name: string;
}

interface UserRow extends RowDataPacket {
	Id: number;
	Username: string;
	PasswordHash: string | null;
	FirstName: string | null;
	LastName: string | null;
}

// A valid BCrypt hash used when the username doesn't exist, so timing doesn't reveal valid usernames.
const DUMMY_HASH = "$2b$11$BzPum9JpOwq5RiOmD5X/1uTmeNPioZIGGF2gNB5e.x12JeAktQUSe";

const encoder = new TextEncoder();

function base64url(bytes: Uint8Array | string): string {
	const data = typeof bytes === "string" ? encoder.encode(bytes) : bytes;
	let binary = "";
	for (const b of data) binary += String.fromCharCode(b);
	return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64url(value: string): Uint8Array {
	const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
	return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function signingKey(env: Env): Promise<CryptoKey> {
	const secret = env.AUTH_SECRET?.trim();
	let raw: ArrayBuffer | Uint8Array;
	if (secret) {
		raw = encoder.encode(secret);
	} else if (env.MYSQL_PASSWORD) {
		raw = await crypto.subtle.digest("SHA-256", encoder.encode(`test-reports-session|${env.MYSQL_PASSWORD}`));
	} else {
		throw new Error("No session signing secret configured (AUTH_SECRET)");
	}
	return crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signToken(env: Env, user: SessionUser): Promise<string> {
	const now = Math.floor(Date.now() / 1000);
	const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
	const payload = base64url(
		JSON.stringify({ sub: String(user.id), usr: user.username, name: user.name, iat: now, exp: now + SESSION_SECONDS }),
	);
	const signature = await crypto.subtle.sign("HMAC", await signingKey(env), encoder.encode(`${header}.${payload}`));
	return `${header}.${payload}.${base64url(new Uint8Array(signature))}`;
}

export async function verifyToken(env: Env, token: string): Promise<SessionUser | null> {
	const parts = token.split(".");
	if (parts.length !== 3) return null;
	const [header, payload, signature] = parts;
	try {
		const ok = await crypto.subtle.verify(
			"HMAC",
			await signingKey(env),
			fromBase64url(signature),
			encoder.encode(`${header}.${payload}`),
		);
		if (!ok) return null;
		const claims = JSON.parse(new TextDecoder().decode(fromBase64url(payload)));
		if (typeof claims.exp !== "number" || claims.exp < Date.now() / 1000) return null;
		return { id: Number(claims.sub), username: String(claims.usr), name: String(claims.name ?? claims.usr) };
	} catch {
		return null;
	}
}

function readCookie(request: Request, name: string): string | null {
	for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
		const [key, ...rest] = part.trim().split("=");
		if (key === name) return rest.join("=");
	}
	return null;
}

function sessionCookie(request: Request, value: string, maxAge: number): string {
	const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
	return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

/** The signed-in user for this request, or null. */
export async function getSessionUser(request: Request, env: Env): Promise<SessionUser | null> {
	const token = readCookie(request, SESSION_COOKIE);
	return token ? verifyToken(env, token) : null;
}

function clientKey(request: Request, username: string): string {
	const ip = request.headers.get("CF-Connecting-IP") ?? "local";
	return `${ip}|${username.toLowerCase()}`;
}

async function tooManyFailures(env: Env, key: string): Promise<boolean> {
	const row = await env.DB.prepare("SELECT failures, window_start FROM auth_failures WHERE key = ?")
		.bind(key)
		.first<{ failures: number; window_start: number }>();
	const now = Math.floor(Date.now() / 1000);
	return !!row && now - row.window_start < FAILURE_WINDOW_SECONDS && row.failures >= MAX_FAILURES;
}

async function recordFailure(env: Env, key: string): Promise<void> {
	const now = Math.floor(Date.now() / 1000);
	await env.DB.prepare(
		`INSERT INTO auth_failures (key, failures, window_start) VALUES (?1, 1, ?2)
		 ON CONFLICT(key) DO UPDATE SET
		   failures = CASE WHEN ?2 - window_start >= ?3 THEN 1 ELSE failures + 1 END,
		   window_start = CASE WHEN ?2 - window_start >= ?3 THEN ?2 ELSE window_start END`,
	)
		.bind(key, now, FAILURE_WINDOW_SECONDS)
		.run();
}

type JsonResponder = (body: unknown, status?: number, headers?: Record<string, string>) => Response;

/** POST /auth/login { username, password } */
export async function login(request: Request, env: Env, json: JsonResponder): Promise<Response> {
	const body = (await request.json().catch(() => null)) as { username?: unknown; password?: unknown } | null;
	const username = typeof body?.username === "string" ? body.username.trim() : "";
	const password = typeof body?.password === "string" ? body.password : "";
	if (!username || !password || username.length > 255 || password.length > 1024) {
		return json({ error: "Enter your username and password" }, 400);
	}

	const key = clientKey(request, username);
	if (await tooManyFailures(env, key)) {
		return json({ error: "Too many failed attempts. Try again in 15 minutes." }, 429);
	}

	const [rows] = await withNxt(env, (conn) =>
		conn.query<UserRow[]>(
			"SELECT Id, Username, PasswordHash, FirstName, LastName FROM Users WHERE Username = ? LIMIT 1",
			[username],
		),
	);
	const user = rows[0];
	// BCrypt.Net may emit $2y$ hashes; bcryptjs reads them as the equivalent $2a$.
	const hash = (user?.PasswordHash || DUMMY_HASH).replace(/^\$2y\$/, "$2a$");
	const valid = (await bcrypt.compare(password, hash).catch(() => false)) && !!user?.PasswordHash;

	if (!user || !valid) {
		await recordFailure(env, key);
		return json({ error: "Invalid username or password" }, 401);
	}

	await env.DB.prepare("DELETE FROM auth_failures WHERE key = ?").bind(key).run();
	const name = [user.FirstName, user.LastName].filter((p) => p && p.trim()).join(" ") || user.Username;
	const sessionUser: SessionUser = { id: user.Id, username: user.Username, name };
	const token = await signToken(env, sessionUser);
	return json({ user: sessionUser }, 200, { "Set-Cookie": sessionCookie(request, token, SESSION_SECONDS) });
}

/** POST /auth/logout */
export function logout(request: Request): Response {
	return new Response(null, { status: 204, headers: { "Set-Cookie": sessionCookie(request, "", 0) } });
}
