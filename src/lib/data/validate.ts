import type {
	Phase,
	PhaseItem,
	PhaseStatus,
	RoadmapKey,
	RoadmapTrack,
	SiteData
} from './types';
import { SITE_CONTENT } from './site-content';

/** Guard helpers for the untyped upstream JSON. */

function isRecord(v: unknown): v is Record<string, unknown> {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function asString(v: unknown): string | null {
	return typeof v === 'string' ? v : null;
}

const NORMAL_STATUS: Record<string, PhaseStatus> = {
	completed: 'done',
	done: 'done',
	wip: 'wip',
	planned: 'planned',
	future: 'future'
};

const BADGE_LABEL: Record<PhaseStatus, string> = {
	done: 'DONE',
	wip: 'IN PROGRESS',
	planned: 'PLANNED',
	future: 'FUTURE'
};

export function normalizeStatus(s: unknown): PhaseStatus {
	if (typeof s === 'string' && Object.hasOwn(NORMAL_STATUS, s)) {
		return NORMAL_STATUS[s];
	}
	return 'planned';
}

export function clampProgress(p: unknown): number | null {
	if (p == null) return null;
	const n = Number(p);
	if (!Number.isFinite(n)) return null;
	return Math.min(100, Math.max(0, n));
}

export function parsePhaseItems(v: unknown): PhaseItem[] {
	if (!Array.isArray(v)) return [];
	const out: PhaseItem[] = [];
	for (const raw of v) {
		if (!isRecord(raw)) continue;
		const text = asString(raw.text);
		if (text === null) continue;
		out.push({ text, done: raw.done === true });
	}
	return out;
}

export function parsePhases(v: unknown): Phase[] {
	if (!Array.isArray(v)) return [];
	const rawPhases: Phase[] = [];
	for (const raw of v) {
		if (!isRecord(raw)) continue;
		const id = asString(raw.id);
		const label = asString(raw.label);
		const name = asString(raw.name);
		const description = asString(raw.description);
		if (id === null || label === null || name === null || description === null) continue;
		const status = normalizeStatus(raw.status);
		rawPhases.push({
			id,
			label,
			name,
			status,
			badge: BADGE_LABEL[status],
			description,
			items: parsePhaseItems(raw.items),
			progress: clampProgress(raw.progress),
			progressLabel: asString(raw.progressLabel),
			// active work starts open; completed, planned and future phases stay closed
			collapsed: status !== 'wip'
		});
	}
	return rawPhases;
}

function phaseCountText(phases: Phase[] | null, key: RoadmapKey): string {
	if (!phases || phases.length === 0) {
		return key === 'mobile' ? 'PLANNED' : 'UNAVAILABLE';
	}
	return `${phases.length} PHASE${phases.length === 1 ? '' : 'S'}`;
}

/**
 * Parse a roadmap envelope ({ updatedAt?, phases? }). Returns phases only
 * when at least one valid phase exists; returns the envelope's own updatedAt.
 * Handles both the current 404 (null) and a future published envelope.
 */
export function parseTrackEnvelope(v: unknown): { phases: Phase[] | null; updatedAt: string | null } {
	if (!isRecord(v)) return { phases: null, updatedAt: null };
	const phases = parsePhases(v.phases);
	return { phases: phases.length > 0 ? phases : null, updatedAt: parseUpdatedAt(v.updatedAt) };
}

export function buildTrack(
	key: RoadmapKey,
	phases: Phase[] | null,
	updatedAt: string | null
): RoadmapTrack {
	const copy = SITE_CONTENT.roadmap.tracks[key];
	const hasData = phases !== null && phases.length > 0;
	return {
		key,
		...copy,
		stateText: phaseCountText(hasData ? phases : null, key),
		sourceNote: hasData
			? updatedAt
				? `Repository snapshot · ${updatedAt}`
				: 'Repository snapshot'
			: '',
		phases: hasData ? phases : null
	};
}

export function parseUpdatedAt(v: unknown): string | null {
	return asString(v);
}

export function buildSiteData(args: {
	backend: unknown;
	web: unknown;
	mobile: unknown;
}): SiteData {
	const backendTrack = parseTrackEnvelope(args.backend);
	const webTrack = parseTrackEnvelope(args.web);
	const mobileTrack = parseTrackEnvelope(args.mobile);

	return {
		content: SITE_CONTENT,
		tracks: [
			buildTrack('backend', backendTrack.phases, backendTrack.updatedAt),
			buildTrack('web', webTrack.phases, webTrack.updatedAt),
			buildTrack('mobile', mobileTrack.phases, mobileTrack.updatedAt)
		]
	};
}
