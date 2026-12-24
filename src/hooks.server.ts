import type { Handle } from '@sveltejs/kit';
import { LOCALE_CODES, LOCALE_INFO, resolveLocale } from '$lib/i18n/locales';

export const handle: Handle = async ({ event, resolve }) => {
	const locale = resolveLocale(event.request);
	event.locals.locale = locale;
	const info = LOCALE_INFO[locale];

	const response = await resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace(
				'<html lang="en" dir="ltr">',
				`<html lang="${locale}" dir="${info.dir}" data-locales="${LOCALE_CODES.join(',')}">`
			)
	});

	if (response.headers.get('content-type')?.includes('text/html')) {
		const existingVary = response.headers.get('vary');
		response.headers.set(
			'vary',
			existingVary ? `${existingVary}, Accept-Language, Cookie` : 'Accept-Language, Cookie'
		);
		response.headers.set('content-language', locale);
	}

	return response;
};
