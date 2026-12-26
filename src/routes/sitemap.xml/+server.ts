import { response } from 'super-sitemap/sveltekit';
import type { RequestHandler } from '@sveltejs/kit';
import { SITE_URL } from '$lib/data/site-content';
import { DEFAULT_LOCALE, LOCALE_CODES } from '$lib/i18n/locales';

export const prerender = true;

export const GET: RequestHandler = async () =>
	response({
		origin: SITE_URL,
		locales: {
			default: DEFAULT_LOCALE,
			alternates: LOCALE_CODES.filter((code) => code !== DEFAULT_LOCALE)
		},
		processPaths: (paths) =>
			paths.map((path) => {
				const alternates = path.alternates;
				if (!alternates) return path;
				const defaultAlternate = alternates.find(
					(alternate) => alternate.hreflang === DEFAULT_LOCALE
				);
				if (!defaultAlternate) return path;
				return {
					...path,
					alternates: [
						...alternates,
						{ hreflang: 'x-default', path: defaultAlternate.path }
					]
				};
			})
	});
