import type { Locale } from './locales';

export interface AiBinding {
	run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface RoadmapTranslationCache {
	match(request: RequestInfo | URL): Promise<Response | undefined>;
	put(request: RequestInfo | URL, response: Response): Promise<void>;
}

export interface RoadmapTranslationRuntime {
	env?: { AI?: AiBinding };
	caches?: { default: RoadmapTranslationCache };
}

export interface PhaseFragment {
	label: string;
	name: string;
	description: string;
	progressLabel: string | null;
	items: string[];
}

const TRANSLATION_MODEL = '@cf/zai-org/glm-4.7-flash';
const CACHE_VERSION = 'v3';
const CACHE_URL_BASE = 'https://cache.minepanel.xyz/roadmap-translation';
const CACHE_TTL_SECONDS = 60 * 60 * 24 * 30;

const LANGUAGE_NAMES: Record<Locale, string> = {
	en: 'English',
	zh: 'Simplified Chinese',
	hi: 'Hindi',
	es: 'Spanish',
	ar: 'Arabic',
	bn: 'Bengali',
	pt: 'Portuguese',
	ru: 'Russian',
	ja: 'Japanese',
	de: 'German',
	fr: 'French',
	id: 'Indonesian',
	tr: 'Turkish',
	ko: 'Korean',
	vi: 'Vietnamese',
	it: 'Italian',
	pl: 'Polish',
	fa: 'Persian',
	ur: 'Urdu',
	nl: 'Dutch'
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
	return typeof value === 'string' ? value : null;
}

function isTranslatable(value: unknown): value is string {
	return typeof value === 'string' && value.length > 0;
}

function extractSource(
	raw: unknown
): { raw: Record<string, unknown>; phases: Record<string, unknown>[]; fragments: PhaseFragment[] } | null {
	if (!isRecord(raw) || !Array.isArray(raw.phases)) return null;
	const phases: Record<string, unknown>[] = [];
	const fragments: PhaseFragment[] = [];
	for (const phase of raw.phases) {
		if (!isRecord(phase)) return null;
		const label = asString(phase.label);
		const name = asString(phase.name);
		const description = asString(phase.description);
		if (label === null || name === null || description === null) return null;
		const progressLabel = asString(phase.progressLabel);
		const items: string[] = [];
		if (phase.items !== undefined) {
			if (!Array.isArray(phase.items)) return null;
			for (const item of phase.items) {
				if (!isRecord(item) || typeof item.text !== 'string') return null;
				items.push(item.text);
			}
		}
		phases.push(phase);
		fragments.push({ label, name, description, progressLabel, items });
	}
	return fragments.length > 0 ? { raw, phases, fragments } : null;
}

function parseTranslatedFragments(value: unknown, source: PhaseFragment[]): PhaseFragment[] | null {
	if (!isRecord(value) || !Array.isArray(value.phases)) return null;
	if (value.phases.length !== source.length) return null;
	const out: PhaseFragment[] = [];
	for (let index = 0; index < source.length; index += 1) {
		const candidate = value.phases[index];
		const original = source[index];
		if (!isRecord(candidate)) return null;
		const label = asString(candidate.label);
		const name = asString(candidate.name);
		const description = asString(candidate.description);
		const progressLabel =
			candidate.progressLabel === null || candidate.progressLabel === undefined
				? null
				: asString(candidate.progressLabel);
		if (!isTranslatable(label) || !isTranslatable(name) || !isTranslatable(description)) return null;
		if (original.progressLabel !== null && !isTranslatable(progressLabel)) return null;
		const rawItems = candidate.items;
		if (!Array.isArray(rawItems) || rawItems.length !== original.items.length) return null;
		const items: string[] = [];
		for (const item of rawItems) {
			if (typeof item !== 'string') return null;
			items.push(item);
		}
		out.push({
			label,
			name,
			description,
			progressLabel: original.progressLabel !== null ? progressLabel : null,
			items
		});
	}
	return out;
}

async function sha256Hex(value: string): Promise<string> {
	const bytes = new TextEncoder().encode(value);
	const digest = await crypto.subtle.digest('SHA-256', bytes);
	return Array.from(new Uint8Array(digest))
		.map((byte) => byte.toString(16).padStart(2, '0'))
		.join('');
}

export async function translationCacheKey(
	locale: Locale,
	trackKey: string,
	source: PhaseFragment[]
): Promise<string> {
	const hash = await sha256Hex(JSON.stringify(source));
	return `${CACHE_URL_BASE}/${CACHE_VERSION}/${locale}/${trackKey}/${hash}`;
}

function extractAiText(result: unknown): string | null {
	if (!isRecord(result)) return null;
	if (typeof result.response === 'string') return result.response;
	if (Array.isArray(result.choices) && result.choices.length > 0) {
		const first = result.choices[0];
		if (isRecord(first) && isRecord(first.message) && typeof first.message.content === 'string') {
			return first.message.content;
		}
	}
	return null;
}

function parseJsonFromModel(text: string): unknown {
	const trimmed = text.trim();
	const withoutFence = trimmed
		.replace(/^```(?:json)?\s*/i, '')
		.replace(/\s*```$/, '')
		.trim();
	try {
		return JSON.parse(withoutFence);
	} catch {
		const start = withoutFence.indexOf('{');
		const end = withoutFence.lastIndexOf('}');
		if (start === -1 || end <= start) return null;
		try {
			return JSON.parse(withoutFence.slice(start, end + 1));
		} catch {
			return null;
		}
	}
}

async function translateChunkWithAi(
	ai: AiBinding,
	language: string,
	source: PhaseFragment[]
): Promise<PhaseFragment[] | null> {
	const { promise: timeout, resolve: expire } = Promise.withResolvers<null>();
	const timer = setTimeout(() => expire(null), 30000);
	const run = ai.run(TRANSLATION_MODEL, {
		messages: [
			{
				role: 'system',
				content:
					'You translate software roadmap data. Return only valid JSON with exactly the same structure, keys and array lengths as the input. Translate only natural-language string values. Keep product names, package names, code identifiers and technical acronyms unchanged.'
			},
			{
				role: 'user',
				content: `Translate the string values to ${language}:\n${JSON.stringify({ phases: source })}`
			}
		],
		temperature: 0,
		max_completion_tokens: 4096,
		chat_template_kwargs: { enable_thinking: false }
	});
	try {
		const result = await Promise.race([run, timeout]);
		if (result === null) return null;
		const text = extractAiText(result);
		if (text === null) return null;
		return parseTranslatedFragments(parseJsonFromModel(text), source);
	} finally {
		clearTimeout(timer);
	}
}

async function translateWithAi(
	ai: AiBinding,
	locale: Locale,
	source: PhaseFragment[]
): Promise<PhaseFragment[] | null> {
	const language = LANGUAGE_NAMES[locale];
	const chunks: PhaseFragment[][] = [];
	let current: PhaseFragment[] = [];
	let currentSize = 0;
	for (const phase of source) {
		const phaseSize = JSON.stringify(phase).length;
		if (current.length > 0 && (current.length >= 4 || currentSize + phaseSize > 6000)) {
			chunks.push(current);
			current = [];
			currentSize = 0;
		}
		current.push(phase);
		currentSize += phaseSize;
	}
	if (current.length > 0) chunks.push(current);

	const results = await Promise.all(
		chunks.map((chunk) => translateChunkWithAi(ai, language, chunk))
	);
	const translated: PhaseFragment[] = [];
	for (const result of results) {
		if (!result) return null;
		translated.push(...result);
	}
	return translated;
}

function applyFragments(
	raw: Record<string, unknown>,
	phases: Record<string, unknown>[],
	translated: PhaseFragment[]
): unknown {
	return {
		...raw,
		phases: phases.map((phase, index) => {
			const fragment = translated[index];
			if (!fragment || !isRecord(phase)) return phase;
			const next: Record<string, unknown> = {
				...phase,
				label: fragment.label,
				name: fragment.name,
				description: fragment.description
			};
			if (fragment.progressLabel !== null) next.progressLabel = fragment.progressLabel;
			if (Array.isArray(phase.items)) {
				next.items = phase.items.map((item, itemIndex) => {
					const text = fragment.items[itemIndex];
					if (isRecord(item) && typeof text === 'string') return { ...item, text };
					return item;
				});
			}
			return next;
		})
	};
}

export async function translateRoadmapEnvelope(
	trackKey: string,
	raw: unknown,
	locale: Locale,
	runtime: RoadmapTranslationRuntime | undefined
): Promise<unknown> {
	if (locale === 'en') return raw;
	const extracted = extractSource(raw);
	if (!extracted) return raw;
	const cache = runtime?.caches?.default;
	const ai = runtime?.env?.AI;
	if (!cache && !ai) return raw;
	try {
		const cacheKey = await translationCacheKey(locale, trackKey, extracted.fragments);
		if (cache) {
			const hit = await cache.match(cacheKey).catch(() => undefined);
			if (hit) {
				const cached = await hit.json().catch(() => null);
				const translated = parseTranslatedFragments(cached, extracted.fragments);
				if (translated) return applyFragments(extracted.raw, extracted.phases, translated);
			}
		}
		if (!ai) return raw;
		const translated = await translateWithAi(ai, locale, extracted.fragments);
		if (!translated) return raw;
		if (cache) {
			await cache
				.put(
					cacheKey,
					new Response(JSON.stringify({ phases: translated }), {
						headers: {
							'content-type': 'application/json',
							'cache-control': `public, max-age=${CACHE_TTL_SECONDS}`
						}
					})
				)
				.catch(() => undefined);
		}
		return applyFragments(extracted.raw, extracted.phases, translated);
	} catch {
		return raw;
	}
}
