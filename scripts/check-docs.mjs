#!/usr/bin/env node

// Documentation integrity gate for the MinePanel site.
// Docs-only commits skip the build gate, so the canonical documents still need
// a real check: every relative Markdown link, every repository path quoted in
// the docs and every package.json script named in the docs must exist in the
// pushed tree.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' });
if (ROOT.status !== 0) {
  process.stderr.write('check-docs: not inside a git working tree\n');
  process.exit(1);
}
const repoRoot = ROOT.stdout.trim();

const tracked = spawnSync('git', ['ls-files', '-z'], { cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
if (tracked.status !== 0) {
  process.stderr.write('check-docs: cannot list tracked files\n');
  process.exit(1);
}
const files = tracked.stdout.split('\0').filter(Boolean);
const fileSet = new Set(files);
const dirSet = new Set();
for (const file of files) {
  const parts = file.split('/');
  for (let index = 1; index < parts.length; index += 1) {
    dirSet.add(parts.slice(0, index).join('/'));
  }
}

const exists = (candidate) => fileSet.has(candidate) || dirSet.has(candidate);
const stripTarget = (target) => {
  const withoutFragment = target.split('#')[0].split('?')[0];
  let decoded = withoutFragment;
  try {
    decoded = decodeURIComponent(withoutFragment);
  } catch {
    // keep the raw target when the percent-encoding is malformed
  }
  return decoded.replace(/\/+$/, '');
};

const packageJson = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
const scripts = new Set(Object.keys(packageJson.scripts ?? {}));

const errors = [];
const markdown = files.filter((file) => file.endsWith('.md'));

const linkPattern = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const codePathPattern = /`((?:src|static|tests|docs|scripts|\.github)\/[^`\s]+)`/g;
const runScriptPattern = /\b(?:bun|npm|pnpm)\s+run\s+([a-z0-9:_-]+)/g;

for (const file of markdown) {
  const text = fs.readFileSync(path.join(repoRoot, file), 'utf8');
  const lines = text.split('\n');
  lines.forEach((line, index) => {
    const where = `${file}:${index + 1}`;
    for (const match of line.matchAll(linkPattern)) {
      const raw = match[1];
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(raw)) continue;
      const target = stripTarget(raw);
      if (target === '') continue;
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), target));
      if (resolved.startsWith('..')) {
        errors.push(`${where}: link target escapes the repository: ${raw}`);
        continue;
      }
      if (!exists(resolved)) errors.push(`${where}: broken relative link: ${raw}`);
    }
    for (const match of line.matchAll(codePathPattern)) {
      const raw = match[1];
      if (/[*<>{}$]|\.\.\./.test(raw)) continue;
      const target = stripTarget(raw);
      if (target === '' || target.endsWith('/')) continue;
      if (!exists(target)) errors.push(`${where}: referenced path does not exist: ${raw}`);
    }
    for (const match of line.matchAll(runScriptPattern)) {
      const name = match[1];
      if (!scripts.has(name)) errors.push(`${where}: documented script not in package.json: ${name}`);
    }
  });
}

if (errors.length > 0) {
  process.stderr.write(`check-docs: ${errors.length} problem(s)\n`);
  for (const error of errors) process.stderr.write(`- ${error}\n`);
  process.exit(1);
}
process.stdout.write(`check-docs: ${markdown.length} markdown file(s) ok\n`);
