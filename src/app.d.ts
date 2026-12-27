import type { Locale } from '$lib/i18n/locales';
import type { AiBinding } from '$lib/i18n/roadmap-translation';

declare global {
	interface Window {
		minepanelSetLocale(locale: string): boolean;
	}

	namespace App {
		interface Locals {
			locale: Locale;
		}

		interface Platform {
			env: {
				AI?: AiBinding;
				/** Optional base URL for roadmap fetches; defaults to raw.githubusercontent.com */
				ROADMAP_BASE_URL?: string;
			};
		}
	}
}

export {};
