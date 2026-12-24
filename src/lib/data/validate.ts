import type { Locale } from '$lib/i18n/locales';
import type {
	Phase,
	PhaseItem,
	PhaseStatus,
	RoadmapKey,
	RoadmapTrack,
	RoadmapUiCopy,
	SiteContent,
	SiteData
} from './types';
import { getSiteContent } from './site-content';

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

function statusBadge(status: PhaseStatus, ui: RoadmapUiCopy): string {
	const labels: Record<PhaseStatus, string> = {
		done: ui.statusDoneBadge,
		wip: ui.statusWipBadge,
		planned: ui.statusPlannedBadge,
		future: ui.statusFutureBadge
	};
	return labels[status];
}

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

export function parsePhases(v: unknown, ui: RoadmapUiCopy = getSiteContent('en').roadmap.ui): Phase[] {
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
			badge: statusBadge(status, ui),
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

function phaseCountText(phases: Phase[] | null, key: RoadmapKey, ui: RoadmapUiCopy): string {
	if (!phases || phases.length === 0) {
		return key === 'mobile' ? ui.planned : ui.unavailable;
	}
	const template = phases.length === 1 ? ui.phaseCount : ui.phaseCountPlural;
	return template.replace('{count}', String(phases.length));
}

/**
 * Parse a roadmap envelope ({ updatedAt?, phases? }). Returns phases only
 * when at least one valid phase exists; returns the envelope's own updatedAt.
 * Handles both the current 404 (null) and a future published envelope.
 */
export function parseTrackEnvelope(
	v: unknown,
	ui: RoadmapUiCopy = getSiteContent('en').roadmap.ui
): { phases: Phase[] | null; updatedAt: string | null } {
	if (!isRecord(v)) return { phases: null, updatedAt: null };
	const phases = parsePhases(v.phases, ui);
	return { phases: phases.length > 0 ? phases : null, updatedAt: parseUpdatedAt(v.updatedAt) };
}

export function buildTrack(
	key: RoadmapKey,
	phases: Phase[] | null,
	updatedAt: string | null,
	content: SiteContent = getSiteContent('en')
): RoadmapTrack {
	const copy = content.roadmap.tracks[key];
	const hasData = phases !== null && phases.length > 0;
	return {
		key,
		...copy,
		stateText: phaseCountText(hasData ? phases : null, key, content.roadmap.ui),
		sourceNote: hasData
			? updatedAt
				? content.roadmap.ui.snapshotWithDate.replace('{date}', updatedAt)
				: content.roadmap.ui.snapshot
			: '',
		phases: hasData ? phases : null
	};
}

export function parseUpdatedAt(v: unknown): string | null {
	return asString(v);
}

export function buildSiteData(
	args: {
		backend: unknown;
		web: unknown;
		mobile: unknown;
	},
	locale: Locale = 'en'
): SiteData {
	const content = getSiteContent(locale);
	const backendTrack = parseTrackEnvelope(args.backend, content.roadmap.ui);
	const webTrack = parseTrackEnvelope(args.web, content.roadmap.ui);
	const mobileTrack = parseTrackEnvelope(args.mobile, content.roadmap.ui);

	return {
		content,
		tracks: [
			buildTrack('backend', backendTrack.phases, backendTrack.updatedAt, content),
			buildTrack('web', webTrack.phases, webTrack.updatedAt, content),
			buildTrack('mobile', mobileTrack.phases, mobileTrack.updatedAt, content)
		]
	};
}
