<script lang="ts">
	import { page } from '$app/state';
	import { SITE_URL } from '$lib/data/site-content';
	import { buildStructuredData } from '$lib/data/structured-data';
	import { DEFAULT_LOCALE, LOCALE_CODES, OG_LOCALE, localizedPath } from '$lib/i18n/locales';
	import { getMessages } from '$lib/i18n/messages';
	import '../lib/styles/tokens.css';
	import '../lib/styles/global.css';
	import '../lib/styles/primitives.css';
	import '../lib/styles/roadmap.css';
	import '../lib/styles/sections.css';

	let { children, data } = $props();
	const isPrivacy = $derived(page.url.pathname === '/privacy' || page.url.pathname.endsWith('/privacy'));
	const messages = $derived(getMessages(data.locale));
	const pageTitle = $derived(
		isPrivacy ? `${messages.privacy.title} - MinePanel` : messages.metadata.title
	);
	const pageDescription = $derived(
		isPrivacy ? messages.privacy.lede.replace(/<[^>]+>/g, '') : messages.metadata.seoDescription
	);
	const basePath = $derived(isPrivacy ? '/privacy' : '/');
	const canonicalUrl = $derived(`${SITE_URL}${localizedPath(data.locale, basePath)}`);
	const alternates = $derived(
		LOCALE_CODES.map((locale) => ({
			locale,
			href: `${SITE_URL}${localizedPath(locale, basePath)}`
		}))
	);
	const defaultHref = $derived(`${SITE_URL}${localizedPath(DEFAULT_LOCALE, basePath)}`);
	const structuredDataJson = $derived(
		JSON.stringify(buildStructuredData(messages.metadata.seoDescription, data.locale))
	);
	// Keep the closing tag split so Svelte does not parse it as this component's script.
	const structuredDataTag = $derived(
		'<script type="application/ld+json">' + structuredDataJson + '</scr' + 'ipt>'
	);
</script>

<svelte:head>
	<link rel="describedby" href="/llms.txt" type="text/markdown" />
	<title>{pageTitle}</title>
	<link rel="icon" type="image/png" href="/favicon.png" />
	<link rel="canonical" href={canonicalUrl} />
	{#each alternates as alternate (alternate.locale)}
		<link rel="alternate" hreflang={alternate.locale} href={alternate.href} />
	{/each}
	<link rel="alternate" hreflang="x-default" href={defaultHref} />
	<meta name="description" content={pageDescription} />

	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="MinePanel" />
	<meta property="og:locale" content={OG_LOCALE[data.locale]} />
	<meta property="og:url" content={canonicalUrl} />
	<meta property="og:title" content={pageTitle} />
	<meta property="og:description" content={pageDescription} />
	<meta property="og:image" content={`${SITE_URL}/og.png`} />
	<meta property="og:image:alt" content={pageTitle} />

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={pageTitle} />
	<meta name="twitter:description" content={pageDescription} />
	<meta name="twitter:image" content={`${SITE_URL}/og.png`} />
	<meta name="twitter:image:alt" content={pageTitle} />
	{@html structuredDataTag}
</svelte:head>

{@render children()}
