<script lang="ts">
	import type { SiteContent } from '$lib/data/types';
	import { localizedPath, type Locale } from '$lib/i18n/locales';
	import {
		DEPLOYMENT_GUIDE_URL,
		LICENSE_URL,
		MINEPANEL_REPOSITORIES,
		WEB_APP_URL
	} from '$lib/data/site-content';
	import Brand from './Brand.svelte';

	let { footer, locale }: { footer: SiteContent['footer']; locale: Locale } = $props();

	const projectLinks = $derived([
		{ label: footer.github, href: MINEPANEL_REPOSITORIES.organization },
		{ label: footer.documentation, href: DEPLOYMENT_GUIDE_URL },
		{ label: footer.webApp, href: WEB_APP_URL }
	]);
</script>

<footer class="site-footer">
	<div class="footer-grid">
		<div>
			<Brand />
			<p class="footer-description">
				{#each footer.description as line, i}
					{#if i > 0}<br />{/if}{line}
				{/each}
			</p>
			<a class="footer-top" href="#about">
				<svg
					width="16"
					height="16"
					viewBox="0 0 16 16"
					fill="none"
					stroke="currentColor"
					stroke-width="1.5"
					stroke-linecap="square"
					aria-hidden="true"
				>
					<path d="M8 14V2M3 7l5-5 5 5" />
				</svg>
				{footer.backToTop}
			</a>
		</div>
		<div class="footer-links">
			<p class="footer-heading">{footer.projectHeading}</p>
			{#each projectLinks as link (link.label)}
				<a class="text-link" href={link.href} target="_blank" rel="noopener">{link.label}</a>
			{/each}
		</div>
		<div class="footer-links">
			<p class="footer-heading">{footer.legalHeading}</p>
			<a class="text-link" href={LICENSE_URL} target="_blank" rel="noopener">{footer.license}</a>
			<a class="text-link" href={localizedPath(locale, '/privacy')}>{footer.privacy}</a>
		</div>
	</div>
	<p class="footer-disclaimer">{footer.disclaimer}</p>
</footer>
