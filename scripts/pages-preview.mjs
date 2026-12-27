#!/usr/bin/env bun
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const portIndex = args.indexOf('--port');
const port = portIndex >= 0 ? args[portIndex + 1] : '8788';
const preview = join(tmpdir(), 'minepanel-pages-preview');
const fixtureDir = resolve('tests/fixtures/roadmaps');

rmSync(preview, { recursive: true, force: true });
mkdirSync(preview, { recursive: true });
cpSync(resolve('.svelte-kit/cloudflare'), resolve(preview, 'cloudflare'), { recursive: true });
cpSync(resolve('.svelte-kit/output'), resolve(preview, 'output'), { recursive: true });
cpSync(resolve('.svelte-kit/cloudflare-tmp'), resolve(preview, 'cloudflare-tmp'), { recursive: true });
symlinkSync(resolve('node_modules'), resolve(preview, 'node_modules'), 'dir');

// Serve committed roadmap snapshots in place of raw.githubusercontent.com so the
// preview (and Playwright parity) renders deterministic upstream data. The worker
// still runs its real fetch/validation path; only the base URL is overridden via
// ROADMAP_BASE_URL. Missing snapshots (e.g. mobile) return 404 like upstream.
const fixtureServer = createServer((request, response) => {
	const pathname = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
	const match = /^\/MinePanelProject\/(minepanel-(?:backend|pwa|mobile))\/refs\/heads\/master\/roadmap\.json$/.exec(
		pathname
	);
	if (!match) {
		response.writeHead(404, { 'content-type': 'text/plain' });
		response.end('404: Not Found');
		return;
	}
	try {
		const body = readFileSync(join(fixtureDir, `${match[1]}.json`));
		response.writeHead(200, { 'content-type': 'application/json' });
		response.end(body);
	} catch {
		response.writeHead(404, { 'content-type': 'text/plain' });
		response.end('404: Not Found');
	}
});
fixtureServer.listen(0, '127.0.0.1');
await new Promise((resolveListen) => fixtureServer.once('listening', resolveListen));
const address = fixtureServer.address();
if (address === null || typeof address === 'string') {
	fixtureServer.close();
	throw new Error('pages-preview: cannot determine fixture server port');
}
const roadmapBaseUrl = `http://127.0.0.1:${address.port}`;

// Local previews should not require Cloudflare credentials for remote AI binding proxies.
// The production deployment config still declares the AI binding in wrangler.jsonc.
const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'));
delete config.ai;
config.pages_build_output_dir = 'cloudflare';
writeFileSync(resolve(preview, 'wrangler.jsonc'), `${JSON.stringify(config, null, '\t')}\n`);

const wrangler = resolve('node_modules/.bin/wrangler');
const child = spawn(
	wrangler,
	[
		'pages',
		'dev',
		'cloudflare',
		'--port',
		String(port),
		'--binding',
		`ROADMAP_BASE_URL=${roadmapBaseUrl}`
	],
	{
		cwd: preview,
		stdio: 'inherit'
	}
);

for (const signal of ['SIGINT', 'SIGTERM']) {
	process.on(signal, () => {
		fixtureServer.close();
		child.kill(signal);
	});
}
child.on('exit', (code) => {
	fixtureServer.close();
	process.exit(code ?? 0);
});
