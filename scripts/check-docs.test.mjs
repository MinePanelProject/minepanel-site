import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const checker = path.resolve(import.meta.dirname, 'check-docs.mjs');
const tempDirs = [];

const gitEnv = {
  ...process.env,
  GIT_AUTHOR_NAME: 'test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
  GIT_CONFIG_NOSYSTEM: '1',
};

test.after(() => {
  for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true });
});

const makeTempDir = (prefix) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
};

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: gitEnv });

const writeFiles = (dir, files) => {
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(dir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
};

const BASE_FILES = {
  'package.json': JSON.stringify({
    scripts: {
      build: 'vite build',
      check: 'svelte-kit sync && svelte-check',
      'pages:preview': 'bun scripts/pages-preview.mjs',
      parity: 'playwright test',
      'check:docs': 'node scripts/check-docs.mjs',
      'test:scripts': 'node --test scripts/*.test.mjs',
    },
  }),
  'src/routes/+page.svelte': '<h1>Home</h1>\n',
  'src/routes/+page.server.ts': 'export const prerender = false;\n',
  'src/routes/[[locale=locale]]/+page.server.ts': 'export const load = () => ({});\n',
  'src/routes/[[locale=locale]]/privacy/+page.svelte': '<h1>Privacy</h1>\n',
  'docs/guide.md': '# Guide\n',
  'docs/my guide.md': '# Spaced\n',
  'README.md': '# Site\n\nSee [the guide](./docs/guide.md), [privacy](/privacy) and `src/routes/+page.svelte`.\n',
};

const createRepo = (files = {}) => {
  const dir = makeTempDir('site-check-docs-');
  git(dir, 'init', '-q', '-b', 'main');
  writeFiles(dir, { ...BASE_FILES, ...files });
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'fixture');
  return dir;
};

const runChecker = (cwd) => spawnSync(process.execPath, [checker], { cwd, encoding: 'utf8', env: gitEnv });

test('clean documentation fixture passes', () => {
  const dir = createRepo();
  const result = runChecker(dir);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /markdown file\(s\) ok/u);
});

test('inline relative links are resolved and escaping targets are rejected', () => {
  const broken = createRepo({ 'README.md': '# Site\n\n[missing](./docs/missing.md)\n' });
  const brokenResult = runChecker(broken);
  assert.equal(brokenResult.status, 1);
  assert.match(brokenResult.stderr, /README\.md:3: broken relative link: \.\/docs\/missing\.md/u);

  const escaping = createRepo({ 'README.md': '# Site\n\n[outside](../../outside.md)\n' });
  const escapingResult = runChecker(escaping);
  assert.equal(escapingResult.status, 1);
  assert.match(escapingResult.stderr, /link target escapes the repository: \.\.\/\.\.\/outside\.md/u);
});

test('angle-bracket link targets are unwrapped and validated', () => {
  const ok = createRepo({
    'README.md': '# Site\n\n[guide](<docs/my guide.md>)\n\n[titled](<docs/guide.md> "Guide")\n',
  });
  const okResult = runChecker(ok);
  assert.equal(okResult.status, 0, okResult.stderr);

  const broken = createRepo({ 'README.md': '# Site\n\n[missing](<docs/missing file.md>)\n' });
  const brokenResult = runChecker(broken);
  assert.equal(brokenResult.status, 1);
  assert.match(brokenResult.stderr, /broken relative link: docs\/missing file\.md/u);
});

test('reference-style links resolve through definitions; undefined labels stay literal', () => {
  const ok = createRepo({
    'README.md': [
      '# Site',
      '',
      'Full [text][guide], collapsed [guide][], shortcut [guide], spaced [s][space].',
      'Undefined [x][nope] and [y][] are literal text.',
      '',
      '[guide]: ./docs/guide.md',
      '[space]: <docs/my guide.md> "Spaced"',
      '',
    ].join('\n'),
  });
  const okResult = runChecker(ok);
  assert.equal(okResult.status, 0, okResult.stderr);

  const broken = createRepo({
    'README.md': [
      '# Site',
      '',
      'Broken [text][bad].',
      '',
      '[bad]: ./docs/nope.md',
      '',
    ].join('\n'),
  });
  const brokenResult = runChecker(broken);
  assert.equal(brokenResult.status, 1);
  assert.match(brokenResult.stderr, /README\.md:3: broken relative link: \.\/docs\/nope\.md/u);
});

test('root-absolute links must resolve to a tracked file or a src/routes route', () => {
  const ok = createRepo({
    'README.md': '# Site\n\n[home](/) and [privacy](/privacy) and [guide](/docs/guide.md)\n',
  });
  const okResult = runChecker(ok);
  assert.equal(okResult.status, 0, okResult.stderr);

  const broken = createRepo({ 'README.md': '# Site\n\n[missing](/no-such-route)\n' });
  const brokenResult = runChecker(broken);
  assert.equal(brokenResult.status, 1);
  assert.match(brokenResult.stderr, /root-absolute link has no matching route or file: \/no-such-route/u);
});

test('backticked repository paths with :line suffixes are validated', () => {
  const ok = createRepo({
    'README.md':
      '# Site\n\n`src/routes/+page.server.ts:12`, `src/routes/+page.svelte:1-4`, `src/routes/[[locale=locale]]/+page.server.ts`, `docs/guide.md#intro`.\n',
  });
  const okResult = runChecker(ok);
  assert.equal(okResult.status, 0, okResult.stderr);

  const broken = createRepo({ 'README.md': '# Site\n\n`src/missing.ts:12`\n' });
  const brokenResult = runChecker(broken);
  assert.equal(brokenResult.status, 1);
  assert.match(brokenResult.stderr, /referenced path does not exist: src\/missing\.ts:12/u);
});

test('fenced code blocks and inline code are skipped for link and path scanning', () => {
  const dir = createRepo({
    'README.md': [
      '# Site',
      '',
      'Inline code `[x](./missing.md)` is not a link.',
      '',
      '```md',
      '[x](./missing.md)',
      '`src/missing.ts`',
      '```',
      '',
    ].join('\n'),
  });
  const result = runChecker(dir);
  assert.equal(result.status, 0, result.stderr);
});

test('documented package.json scripts are checked everywhere, including code blocks', () => {
  const ok = createRepo({
    'README.md': '# Site\n\n```sh\nbun run build\nbun run parity\nbun run check:docs\n```\n\nRun `bun run check`.\n',
  });
  const okResult = runChecker(ok);
  assert.equal(okResult.status, 0, okResult.stderr);

  const fenced = createRepo({ 'README.md': '# Site\n\n```sh\nbun run nope:nope\n```\n' });
  const fencedResult = runChecker(fenced);
  assert.equal(fencedResult.status, 1);
  assert.match(fencedResult.stderr, /documented script not in package\.json: nope:nope/u);

  const prose = createRepo({ 'README.md': '# Site\n\nUse `npm run also-missing` to deploy.\n' });
  const proseResult = runChecker(prose);
  assert.equal(proseResult.status, 1);
  assert.match(proseResult.stderr, /documented script not in package\.json: also-missing/u);
});

test('checker refuses to run outside a git working tree', () => {
  const dir = makeTempDir('site-check-docs-nogit-');
  const result = spawnSync(process.execPath, [checker], { cwd: dir, encoding: 'utf8', env: gitEnv });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /not inside a git working tree/u);
});
