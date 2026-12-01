/**
 * Front Worker: serves the static Astro site and forwards /api/* to the back Worker
 * through a service binding, so the browser talks to a single origin (session cookie, no CORS).
 * Only /api/* runs this code (assets.run_worker_first); every other request is served as a static asset.
 */
interface Fetcher {
	fetch(request: Request): Promise<Response>;
}

interface Env {
	ASSETS: Fetcher;
	API: Fetcher;
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const { pathname } = new URL(request.url);
		if (pathname === "/api" || pathname.startsWith("/api/")) return env.API.fetch(request);
		return env.ASSETS.fetch(request);
	},
};
