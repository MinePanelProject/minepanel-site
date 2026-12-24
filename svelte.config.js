import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),

	kit: {
		adapter: adapter({
			config: 'wrangler.jsonc',
			platformProxy: { remoteBindings: false },
			routes: {
				// All routes match the function (include: ['/*']); `<all>`
				// excludes build artifacts, static files, and prerendered routes
				// at build time. The homepage and privacy notice are rendered at runtime
				// (`prerender = false`), so the function resolves locale and roadmap data
				// per request; no manual redeploys are needed.
				include: ['/*'],
				exclude: ['<all>']
			}
		})
	}
};

export default config;
