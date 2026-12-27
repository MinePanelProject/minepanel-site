#!/usr/bin/env bun

// Scheduled live check of the three roadmap sources the site fetches at request
// time. Unlike `bun run parity` (which renders committed fixtures), this script
// always hits the real upstream URLs so drift is reported: backend and web must
// return HTTP 200 with a valid parsed envelope; mobile 404 is the expected
// planned state (a published mobile roadmap is reported, and must parse).
// Intended for the scheduled workflow, not as a PR gate.

import { roadmapUrls } from '../src/lib/data/endpoints.ts';
import { parseTrackEnvelope } from '../src/lib/data/validate.ts';

const TIMEOUT_MS = 15000;
const urls = roadmapUrls();
const targets = [
	{ key: 'backend', url: urls.backend, required: true },
	{ key: 'web', url: urls.web, required: true },
	{ key: 'mobile', url: urls.mobile, required: false }
];

let failed = false;

for (const target of targets) {
	try {
		const response = await fetch(target.url, {
			headers: { Accept: 'application/vnd.github+json' },
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
		if (response.status === 404 && !target.required) {
			console.log(`${target.key}: 404 (not published; expected planned state)`);
			continue;
		}
		if (!response.ok) {
			failed = true;
			console.error(`${target.key}: HTTP ${response.status} ${target.url}`);
			continue;
		}
		const parsed = parseTrackEnvelope(await response.json());
		if (!parsed.phases || parsed.phases.length === 0) {
			failed = true;
			console.error(`${target.key}: HTTP 200 but no valid phases envelope ${target.url}`);
			continue;
		}
		console.log(
			`${target.key}: 200 parsed ${parsed.phases.length} phase(s), updatedAt=${parsed.updatedAt ?? 'none'}`
		);
	} catch (error) {
		failed = true;
		console.error(
			`${target.key}: fetch/parse failed: ${error instanceof Error ? error.message : String(error)}`
		);
	}
}

if (failed) {
	console.error('upstream roadmaps: FAILED');
	process.exit(1);
}
console.log('upstream roadmaps: ok');
