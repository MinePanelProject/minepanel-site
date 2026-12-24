<script lang="ts">
	import { page } from '$app/state';
	import { SITE_URL } from '$lib/data/site-content';
	import { buildStructuredData } from '$lib/data/structured-data';
	import { getMessages } from '$lib/i18n/messages';
	import '../lib/styles/tokens.css';
	import '../lib/styles/global.css';
	import '../lib/styles/primitives.css';
	import '../lib/styles/roadmap.css';
	import '../lib/styles/sections.css';

	let { children, data } = $props();
	const isPrivacy = $derived(page.url.pathname === '/privacy');
	const messages = $derived(getMessages(data.locale));
	const pageTitle = $derived(
		isPrivacy ? `${messages.privacy.title} - MinePanel` : messages.metadata.title
	);
	const pageDescription = $derived(
		isPrivacy ? messages.privacy.lede.replace(/<[^>]+>/g, '') : messages.metadata.seoDescription
	);
	const canonicalUrl = $derived(`${SITE_URL}${isPrivacy ? '/privacy' : '/'}`);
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
	<meta name="description" content={pageDescription} />

	<meta property="og:type" content="website" />
	<meta property="og:url" content={canonicalUrl} />
	<meta property="og:title" content={pageTitle} />
	<meta property="og:description" content={pageDescription} />
	<meta property="og:image" content={`${SITE_URL}/og.png`} />

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={pageTitle} />
	<meta name="twitter:description" content={pageDescription} />
	<meta name="twitter:image" content={`${SITE_URL}/og.png`} />
	{@html structuredDataTag}
</svelte:head>

{@render children()}
