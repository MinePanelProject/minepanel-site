import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  HASHED_FILES,
  WORKERD_UNSUPPORTED_PATTERNS,
  acquireLock,
  cacheKey,
  classifyPaths,
  classifyWorkerdProbe,
  hashFilesAtOid,
  parseAttributes,
} from './pre-push.mjs';

const prePushPath = path.resolve(import.meta.dirname, 'pre-push.mjs');
const checkDocsPath = path.resolve(import.meta.dirname, 'check-docs.mjs');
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

const writeFile = (file, content, mode = 0o644) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, { mode });
  fs.chmodSync(file, mode);
};

const findCacheEntries = (cache) => {
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.json')) found.push(full);
    }
  };
  walk(cache);
  return found;
};

test('parseAttributes accepts four-field hex lines and rejects malformed input', () => {
  const oid = 'a'.repeat(40);
  const zero = '0'.repeat(40);
  const entries = parseAttributes(`refs/heads/main ${oid} refs/heads/main ${zero}\n\n`);
  assert.deepEqual(entries, [
    { localRef: 'refs/heads/main', localOid: oid, remoteRef: 'refs/heads/main', remoteOid: zero },
  ]);
  assert.throws(() => parseAttributes('refs/heads/main nothex refs/heads/main 0\n'), /malformed object id/u);
  assert.throws(() => parseAttributes('one two three\n'), /malformed pre-push input line/u);
});

test('classifyPaths treats only documentation files as the docs tier and an empty diff as docs', () => {
  assert.deepEqual(classifyPaths([]), { tier: 'docs', reason: 'no file changes' });
  assert.equal(classifyPaths(['README.md', 'AGENTS.md', 'docs/deployment.md']).tier, 'docs');
  assert.equal(classifyPaths(['package.json']).tier, 'full');
  assert.equal(classifyPaths(['src/routes/+page.svelte']).tier, 'full');
  assert.equal(classifyPaths(['README.md', 'src/routes/+page.svelte']).tier, 'full');
});

test('acquireLock never steals a lock whose pid is alive, however old the file is', () => {
  const cacheRoot = makeTempDir('site-lock-live-');
  const lockFile = path.join(cacheRoot, 'lock.json');
  fs.writeFileSync(lockFile, JSON.stringify({ pid: process.pid, startedAt: '2020-01-01T00:00:00.000Z' }));
  const old = new Date(Date.now() - 24 * 60 * 60 * 1000);
  fs.utimesSync(lockFile, old, old);

  assert.throws(
    () => acquireLock(cacheRoot, { waitMs: 400 }),
    new RegExp(`another pre-push validation holds .* \\(pid ${process.pid}\\)`),
  );
  assert.equal(JSON.parse(fs.readFileSync(lockFile, 'utf8')).pid, process.pid);
  fs.rmSync(lockFile, { force: true });
});

test('acquireLock reclaims a lock whose pid is dead', () => {
  const cacheRoot = makeTempDir('site-lock-dead-');
  const deadPid = spawnSync(process.execPath, ['-e', '']).pid;
  const lockFile = path.join(cacheRoot, 'lock.json');
  fs.writeFileSync(lockFile, JSON.stringify({ pid: deadPid, startedAt: '2026-12-26T00:00:00.000Z' }));

  const acquired = acquireLock(cacheRoot, { waitMs: 500 });
  assert.equal(acquired, lockFile);
  assert.equal(JSON.parse(fs.readFileSync(lockFile, 'utf8')).pid, process.pid);
  fs.rmSync(lockFile, { force: true });
});

test('acquireLock only reclaims a corrupt lock after the stale window', () => {
  const freshRoot = makeTempDir('site-lock-corrupt-fresh-');
  fs.writeFileSync(path.join(freshRoot, 'lock.json'), 'not json');
  assert.throws(
    () => acquireLock(freshRoot, { waitMs: 250, corruptStaleMs: 60_000 }),
    /another pre-push validation holds/u,
  );

  const oldRoot = makeTempDir('site-lock-corrupt-old-');
  const lockFile = path.join(oldRoot, 'lock.json');
  fs.writeFileSync(lockFile, 'not json');
  const old = new Date(Date.now() - 60 * 60 * 1000);
  fs.utimesSync(lockFile, old, old);
  const acquired = acquireLock(oldRoot, { waitMs: 250, corruptStaleMs: 60_000 });
  assert.equal(acquired, lockFile);
  assert.equal(JSON.parse(fs.readFileSync(lockFile, 'utf8')).pid, process.pid);
});

test('cache key hashes hook and checker files from the pushed OID tree, not the working tree', () => {
  const root = makeTempDir('site-cache-key-');
  git(root, 'init', '-q', '-b', 'main');
  writeFile(path.join(root, 'package.json'), '{"name":"fixture"}\n');
  writeFile(path.join(root, 'scripts', 'check-docs.mjs'), '// checker v1\n');
  writeFile(path.join(root, 'scripts', 'pre-push.mjs'), '// pre-push v1\n');
  writeFile(path.join(root, 'scripts', 'install-git-hooks.mjs'), '// installer v1\n');
  writeFile(path.join(root, '.githooks', 'pre-push'), '#!/usr/bin/env bash\nexit 0\n', 0o755);
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'v1');
  const oid1 = git(root, 'rev-parse', 'HEAD').trim();

  writeFile(path.join(root, 'scripts', 'check-docs.mjs'), '// checker v2\n');
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'v2');
  const oid2 = git(root, 'rev-parse', 'HEAD').trim();

  const hash1 = hashFilesAtOid(root, oid1, HASHED_FILES);
  const hash2 = hashFilesAtOid(root, oid2, HASHED_FILES);
  assert.notEqual(hash1, hash2, 'a different checker blob changes the tree hash');

  const key1 = cacheKey(root, { oid: oid1, tier: 'full' }, 'code');
  assert.equal(cacheKey(root, { oid: oid1, tier: 'full' }, 'code'), key1, 'key is stable for the same OID');
  assert.notEqual(cacheKey(root, { oid: oid2, tier: 'full' }, 'code'), key1, 'a new OID changes the key');
  assert.notEqual(cacheKey(root, { oid: oid1, tier: 'docs' }, 'docs'), key1, 'tier/scope change the key');

  // Uncommitted working-tree edits must not leak into the key for a pushed OID.
  writeFile(path.join(root, 'scripts', 'check-docs.mjs'), '// checker WORKING TREE\n');
  assert.equal(hashFilesAtOid(root, oid1, HASHED_FILES), hash1);
  assert.equal(cacheKey(root, { oid: oid1, tier: 'full' }, 'code'), key1);
});

test('workerd probe classifies only the explicit tcmalloc abort as host-unsupported', () => {
  assert.equal(classifyWorkerdProbe({ status: 0, stdout: 'v1.20261226' }).kind, 'ok');
  assert.equal(
    classifyWorkerdProbe({
      status: 134,
      stderr: 'MmapAligned() failed - unable to allocate with tag\nFATAL ERROR: Out of memory trying to allocate internal tcmalloc data',
    }).kind,
    'unsupported',
  );
  assert.equal(classifyWorkerdProbe({ status: null, signal: 'SIGABRT', stderr: 'MmapAligned() failed' }).kind, 'unsupported');
  assert.equal(classifyWorkerdProbe({ status: 134, stderr: 'some unrelated abort' }).kind, 'error');
  assert.equal(classifyWorkerdProbe({ status: 1, stderr: 'Out of memory trying to allocate internal tcmalloc data' }).kind, 'error');
  assert.equal(classifyWorkerdProbe({ error: new Error('spawnSync workerd ETIMEDOUT') }).kind, 'error');
  assert.equal(classifyWorkerdProbe({ status: null, signal: 'SIGTERM' }).kind, 'error');
  assert.ok(WORKERD_UNSUPPORTED_PATTERNS.length >= 1);
});

const fakeBunDir = () => {
  const bin = makeTempDir('site-fake-bun-');
  writeFile(
    path.join(bin, 'bun'),
    '#!/usr/bin/env bash\nif [ "$1" = "--version" ]; then echo "1.3.14"; exit 0; fi\nexit 0\n',
    0o755,
  );
  return bin;
};

const routePath = 'node_modules/@cloudflare/workerd-linux-arm64/bin/workerd';

const fullTierRepo = ({ workerd = null } = {}) => {
  const root = makeTempDir('site-prepush-full-');
  git(root, 'init', '-q', '-b', 'main');
  writeFile(
    path.join(root, 'package.json'),
    JSON.stringify({ scripts: { build: 'vite build', check: 'svelte-check', 'check:docs': 'node scripts/check-docs.mjs' } }),
  );
  writeFile(path.join(root, 'README.md'), '# Fixture\n');
  writeFile(path.join(root, '.githooks', 'pre-push'), '#!/usr/bin/env bash\nexit 0\n', 0o755);
  writeFile(path.join(root, 'scripts', 'check-docs.mjs'), fs.readFileSync(checkDocsPath));
  writeFile(path.join(root, 'scripts', 'pre-push.mjs'), '// stub\n');
  writeFile(path.join(root, '.svelte-kit', 'cloudflare', '_worker.js'), '// worker\n');
  writeFile(path.join(root, '.svelte-kit', 'cloudflare', '_routes.json'), '{}\n');
  if (workerd !== null) writeFile(path.join(root, routePath), workerd, 0o755);
  git(root, 'add', '-A');
  git(root, 'add', '-f', '.svelte-kit');
  if (workerd !== null) git(root, 'add', '-f', 'node_modules');
  git(root, 'commit', '-q', '-m', 'base');
  const base = git(root, 'rev-parse', 'HEAD').trim();
  writeFile(path.join(root, 'src', 'page.ts'), 'export const page = 1;\n');
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'code');
  const tip = git(root, 'rev-parse', 'HEAD').trim();
  return { root, base, tip };
};

const runFull = (repo, cache) =>
  spawnSync(process.execPath, [prePushPath], {
    cwd: repo.root,
    input: `refs/heads/main ${repo.tip} refs/heads/main ${repo.base}\n`,
    encoding: 'utf8',
    env: { ...gitEnv, XDG_CACHE_HOME: cache, PATH: `${fakeBunDir()}:${process.env.PATH}` },
  });

test('full tier fails (never downgrades) when workerd is missing after install', () => {
  const repo = fullTierRepo();
  const cache = makeTempDir('site-prepush-cache-');
  const result = runFull(repo, cache);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /build probe FAILED: workerd binary not found after install/u);
  assert.deepEqual(findCacheEntries(cache), [], 'a failed probe is never cached');
});

test('full tier fails on an unexpected workerd crash', () => {
  const repo = fullTierRepo({ workerd: '#!/usr/bin/env bash\necho "segfault simulation" >&2\nexit 3\n' });
  const cache = makeTempDir('site-prepush-cache-');
  const result = runFull(repo, cache);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /build probe FAILED: workerd --version exited 3/u);
  assert.deepEqual(findCacheEntries(cache), []);
});

test('full tier records check-only coverage only for the explicit host limitation', () => {
  const repo = fullTierRepo({
    workerd:
      '#!/usr/bin/env bash\necho "MmapAligned() failed - unable to allocate with tag" >&2\necho "FATAL ERROR: Out of memory trying to allocate internal tcmalloc data" >&2\nexit 134\n',
  });
  const cache = makeTempDir('site-prepush-cache-');
  const result = runFull(repo, cache);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /build UNSUPPORTED: workerd --version aborted with the tcmalloc address-space mapping failure/u);
  const entries = findCacheEntries(cache);
  assert.equal(entries.length, 1);
  const entry = JSON.parse(fs.readFileSync(entries[0], 'utf8'));
  assert.equal(entry.tier, 'full');
  assert.match(entry.coverage, /^check-only: build unsupported on this host/u);
});

test('full tier builds and records full coverage when workerd runs', () => {
  const repo = fullTierRepo({ workerd: '#!/usr/bin/env bash\necho "v1.20261226"\nexit 0\n' });
  const cache = makeTempDir('site-prepush-cache-');
  const result = runFull(repo, cache);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /build ok/u);
  assert.match(result.stdout, /full gate passed \(full\)/u);
  const entries = findCacheEntries(cache);
  assert.equal(entries.length, 1);
  const entry = JSON.parse(fs.readFileSync(entries[0], 'utf8'));
  assert.equal(entry.coverage, 'full');
});

const docsTierRepo = ({ includeChecker = true } = {}) => {
  const root = makeTempDir('site-prepush-docs-');
  git(root, 'init', '-q', '-b', 'main');
  writeFile(
    path.join(root, 'package.json'),
    JSON.stringify({ scripts: { build: 'vite build', 'check:docs': 'node scripts/check-docs.mjs' } }),
  );
  writeFile(path.join(root, 'README.md'), '# Fixture\n');
  writeFile(path.join(root, '.githooks', 'pre-push'), '#!/usr/bin/env bash\nexit 0\n', 0o755);
  if (includeChecker) writeFile(path.join(root, 'scripts', 'check-docs.mjs'), fs.readFileSync(checkDocsPath));
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'base');
  const base = git(root, 'rev-parse', 'HEAD').trim();
  writeFile(path.join(root, 'README.md'), '# Fixture\n\nDocs-only change.\n');
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'docs');
  const tip = git(root, 'rev-parse', 'HEAD').trim();
  return { root, base, tip };
};

test('docs-only push records coverage "docs" (never "full") and hits the cache', () => {
  const repo = docsTierRepo();
  const cache = makeTempDir('site-prepush-cache-');
  const input = `refs/heads/main ${repo.tip} refs/heads/main ${repo.base}\n`;
  const env = { ...gitEnv, XDG_CACHE_HOME: cache };

  const first = spawnSync(process.execPath, [prePushPath], { cwd: repo.root, input, encoding: 'utf8', env });
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /docs gate passed \(docs\)/u);
  assert.doesNotMatch(first.stdout, /\(full\)/u);

  const entries = findCacheEntries(cache);
  assert.equal(entries.length, 1);
  const entry = JSON.parse(fs.readFileSync(entries[0], 'utf8'));
  assert.equal(entry.tier, 'docs');
  assert.equal(entry.coverage, 'docs');
  assert.equal(entry.status, 'pass');

  const second = spawnSync(process.execPath, [prePushPath], { cwd: repo.root, input, encoding: 'utf8', env });
  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /cache hit \(docs\)/u);

  assert.equal(git(repo.root, 'worktree', 'list').trim().split('\n').length, 1, 'temporary worktree removed');
  assert.equal(fs.existsSync(path.join(cache, 'lock.json')), false, 'lock released');
});

test('push of a tree without the tracked checker fails closed instead of skipping validation', () => {
  const repo = docsTierRepo({ includeChecker: false });
  const cache = makeTempDir('site-prepush-cache-');
  const input = `refs/heads/main ${repo.tip} refs/heads/main ${repo.base}\n`;
  const result = spawnSync(process.execPath, [prePushPath], {
    cwd: repo.root,
    input,
    encoding: 'utf8',
    env: { ...gitEnv, XDG_CACHE_HOME: cache },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /lacks scripts\/check-docs\.mjs/u);
});
