import type { Graph } from 'schema-dts';
import type { Locale } from '$lib/i18n/locales';
import { SITE_CONTENT, SITE_URL } from './site-content';

export function buildStructuredData(description: string, locale: Locale): Graph {
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebSite',
				'@id': `${SITE_URL}/#website`,
				url: `${SITE_URL}/`,
				name: 'MinePanel',
				description,
				inLanguage: locale
			},
			{
				'@type': 'SoftwareApplication',
				'@id': `${SITE_URL}/#software`,
				name: 'MinePanel',
				url: `${SITE_URL}/`,
				description,
				applicationCategory: 'DeveloperApplication',
				applicationSubCategory: 'Minecraft server management',
				operatingSystem: 'Linux',
				inLanguage: locale,
				isAccessibleForFree: true,
				license: 'https://opensource.org/license/mit/'
			}
		]
	};
}

export const STRUCTURED_DATA: Graph = buildStructuredData(
	SITE_CONTENT.metadata.seoDescription,
	'en'
);
