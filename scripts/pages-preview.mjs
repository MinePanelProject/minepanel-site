#!/usr/bin/env bun
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const portIndex = args.indexOf('--port');
const port = portIndex >= 0 ? args[portIndex + 1] : '8788';
const preview = join(tmpdir(), 'minepanel-pages-preview');

rmSync(preview, { recursive: true, force: true });
mkdirSync(preview, { recursive: true });
cpSync(resolve('.svelte-kit/cloudflare'), resolve(preview, 'cloudflare'), { recursive: true });
cpSync(resolve('.svelte-kit/output'), resolve(preview, 'output'), { recursive: true });
cpSync(resolve('.svelte-kit/cloudflare-tmp'), resolve(preview, 'cloudflare-tmp'), { recursive: true });
symlinkSync(resolve('node_modules'), resolve(preview, 'node_modules'), 'dir');

// Local previews should not require Cloudflare credentials for remote AI binding proxies.
// The production deployment config still declares the AI binding in wrangler.jsonc.
const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'));
delete config.ai;
config.pages_build_output_dir = 'cloudflare';
writeFileSync(resolve(preview, 'wrangler.jsonc'), `${JSON.stringify(config, null, '\t')}\n`);

const wrangler = resolve('node_modules/.bin/wrangler');
const child = spawn(wrangler, ['pages', 'dev', 'cloudflare', '--port', String(port)], {
	cwd: preview,
	stdio: 'inherit'
});

for (const signal of ['SIGINT', 'SIGTERM']) {
	process.on(signal, () => child.kill(signal));
}
child.on('exit', (code) => process.exit(code ?? 0));
