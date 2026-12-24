<script lang="ts">
	import { localizedPath } from '$lib/i18n/locales';
	import { getMessages } from '$lib/i18n/messages';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const privacy = $derived(getMessages(data.locale).privacy);
	const homeHref = $derived(localizedPath(data.locale, '/'));
	const formattedDate = $derived(
		new Intl.DateTimeFormat(data.locale, {
			day: 'numeric',
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC'
		}).format(new Date(`${privacy.updatedIso}T00:00:00Z`))
	);
</script>

<main class="legal-page">
	<a class="legal-back" href={homeHref}>{privacy.back}</a>
	<p class="section-kicker">{privacy.kicker}</p>
	<h1 class="section-title">{privacy.title}</h1>
	<p class="legal-lede">{@html privacy.lede}</p>

	{#each privacy.sections as section (section.heading)}
		<section class="legal-section">
			<h2>{section.heading}</h2>
			{@html section.html}
		</section>
	{/each}

	<p class="legal-updated">
		{privacy.updatedLabel} <time datetime={privacy.updatedIso}>{formattedDate}</time>
	</p>
</main>
