import type { Locale } from '$lib/i18n/locales';
import {
	translateRoadmapEnvelope,
	type RoadmapTranslationRuntime
} from '$lib/i18n/roadmap-translation';
import { ROADMAP_BASE_URL, roadmapUrls } from './endpoints';
import { buildSiteData } from './validate';
import type { SiteData } from './types';

const FETCH_TIMEOUT_MS = 8000;
const HEADERS = { Accept: 'application/vnd.github+json' };

/**
 * Cloudflare `fetch` extension (`cf`): the standard `RequestInit` type does not
 * model it, so the loader pins the extension to this local subtype. `fetch`
 * accepts it because the interface extends `RequestInit`.
 */
interface CfCacheRequestInit extends RequestInit {
	cf?: {
		cacheEverything: true;
		cacheTtlByStatus: Record<string, number>;
	};
}

const ROADMAP_FETCH_INIT: CfCacheRequestInit = {
	cf: {
		cacheEverything: true,
		// subrequest cache TTLs: 2xx 10 minutes, 404 60 s; 5xx is never cached
		// so origin failures keep being retried instead of served stale
		cacheTtlByStatus: {
			'200-299': 600,
			'404': 60,
			'500-599': 0
		}
	}
};

async function fetchJson(url: string): Promise<unknown | null> {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
	try {
		const res = await fetch(url, {
			...ROADMAP_FETCH_INIT,
			headers: HEADERS,
			signal: controller.signal
		});
		if (!res.ok) return null;
		return await res.json();
	} catch {
		return null;
	} finally {
		clearTimeout(timer);
	}
}

type SiteRuntime = Omit<RoadmapTranslationRuntime, 'env'> & {
	env?: NonNullable<RoadmapTranslationRuntime['env']> & { ROADMAP_BASE_URL?: string };
};

function resolveRoadmapUrls(runtime?: SiteRuntime) {
	const configured = runtime?.env?.ROADMAP_BASE_URL;
	const base =
		typeof configured === 'string' && configured.trim() !== ''
			? configured.trim()
			: ROADMAP_BASE_URL;
	return roadmapUrls(base);
}

/**
 * Fetch and normalize all site content at request time in the Cloudflare runtime.
 * Every endpoint is independent: a failure only degrades its own section.
 */
export async function loadSiteData(
	locale: Locale = 'en',
	runtime?: SiteRuntime
): Promise<SiteData> {
	const urls = resolveRoadmapUrls(runtime);
	const [backend, web, mobile] = await Promise.all([
		fetchJson(urls.backend),
		fetchJson(urls.web),
		fetchJson(urls.mobile)
	]);

	const [translatedBackend, translatedWeb, translatedMobile] = await Promise.all([
		translateRoadmapEnvelope('backend', backend, locale, runtime),
		translateRoadmapEnvelope('web', web, locale, runtime),
		translateRoadmapEnvelope('mobile', mobile, locale, runtime)
	]);

	return buildSiteData({ backend: translatedBackend, web: translatedWeb, mobile: translatedMobile }, locale);
}
