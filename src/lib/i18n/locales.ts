export const LOCALE_INFO = {
	en: { name: 'English', dir: 'ltr' },
	zh: { name: '简体中文', dir: 'ltr' },
	hi: { name: 'हिन्दी', dir: 'ltr' },
	es: { name: 'Español', dir: 'ltr' },
	ar: { name: 'العربية', dir: 'rtl' },
	bn: { name: 'বাংলা', dir: 'ltr' },
	pt: { name: 'Português', dir: 'ltr' },
	ru: { name: 'Русский', dir: 'ltr' },
	ja: { name: '日本語', dir: 'ltr' },
	de: { name: 'Deutsch', dir: 'ltr' },
	fr: { name: 'Français', dir: 'ltr' },
	id: { name: 'Bahasa Indonesia', dir: 'ltr' },
	tr: { name: 'Türkçe', dir: 'ltr' },
	ko: { name: '한국어', dir: 'ltr' },
	vi: { name: 'Tiếng Việt', dir: 'ltr' },
	it: { name: 'Italiano', dir: 'ltr' },
	pl: { name: 'Polski', dir: 'ltr' },
	fa: { name: 'فارسی', dir: 'rtl' },
	ur: { name: 'اردو', dir: 'rtl' },
	nl: { name: 'Nederlands', dir: 'ltr' }
} as const;

export type Locale = keyof typeof LOCALE_INFO;
export type TextDirection = (typeof LOCALE_INFO)[Locale]['dir'];

export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_COOKIE = 'minepanel_locale';
export const LOCALE_CODES = Object.keys(LOCALE_INFO) as Locale[];

export const OG_LOCALE: Record<Locale, string> = {
	en: 'en_US',
	zh: 'zh_CN',
	hi: 'hi_IN',
	es: 'es_ES',
	ar: 'ar_SA',
	bn: 'bn_BD',
	pt: 'pt_BR',
	ru: 'ru_RU',
	ja: 'ja_JP',
	de: 'de_DE',
	fr: 'fr_FR',
	id: 'id_ID',
	tr: 'tr_TR',
	ko: 'ko_KR',
	vi: 'vi_VN',
	it: 'it_IT',
	pl: 'pl_PL',
	fa: 'fa_IR',
	ur: 'ur_PK',
	nl: 'nl_NL'
};

export function localizedPath(locale: Locale, pathname: string): string {
	const base = pathname === '/' ? '/' : pathname.startsWith('/') ? pathname : `/${pathname}`;
	if (locale === DEFAULT_LOCALE) return base;
	return base === '/' ? `/${locale}` : `/${locale}${base}`;
}

export function localeFromPathname(pathname: string): Locale | null {
	const segment = pathname.split('/')[1];
	return isLocale(segment) ? segment : null;
}

export interface LanguageGroup {
	key: 'europe' | 'asia';
	codes: readonly Locale[];
}

export const LANGUAGE_GROUPS: readonly LanguageGroup[] = [
	{ key: 'europe', codes: ['en', 'de', 'es', 'fr', 'it', 'nl', 'pl', 'pt', 'ru'] },
	{ key: 'asia', codes: ['zh', 'hi', 'bn', 'id', 'ja', 'ko', 'fa', 'ur', 'ar', 'tr', 'vi'] }
];

export function isLocale(value: unknown): value is Locale {
	return typeof value === 'string' && Object.hasOwn(LOCALE_INFO, value);
}

function readCookie(header: string, name: string): string | null {
	for (const part of header.split(';')) {
		const separator = part.indexOf('=');
		if (separator === -1) continue;
		if (part.slice(0, separator).trim() !== name) continue;
		try {
			return decodeURIComponent(part.slice(separator + 1).trim());
		} catch {
			return null;
		}
	}
	return null;
}

function localeFromAcceptLanguage(header: string): Locale | null {
	const candidates = header
		.split(',')
		.map((entry, index) => {
			const [tag, ...params] = entry.trim().split(';');
			let quality = 1;
			for (const param of params) {
				const [key, value] = param.trim().split('=');
				if (key === 'q') {
					const parsed = Number.parseFloat(value);
					quality = Number.isFinite(parsed) ? parsed : 0;
				}
			}
			return { tag: tag.toLowerCase(), quality, index };
		})
		.filter((candidate) => candidate.tag.length > 0 && candidate.quality > 0)
		.sort((a, b) => b.quality - a.quality || a.index - b.index);

	for (const { tag } of candidates) {
		const base = tag.split('-')[0];
		if (isLocale(base)) return base;
	}
	return null;
}

export function resolveLocale(request: Request): Locale {
	const cookie = readCookie(request.headers.get('cookie') ?? '', LOCALE_COOKIE);
	if (isLocale(cookie)) return cookie;
	const acceptLanguage = request.headers.get('accept-language');
	if (acceptLanguage) {
		const matched = localeFromAcceptLanguage(acceptLanguage);
		if (matched) return matched;
	}
	return DEFAULT_LOCALE;
}
