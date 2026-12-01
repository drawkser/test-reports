// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	vite: {
		server: {
			// Local dev: same-origin API like production (front Worker forwards /api to the back Worker).
			proxy: {
				'/api': { target: 'http://localhost:8787', changeOrigin: false },
			},
		},
	},
});
