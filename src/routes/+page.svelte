<script lang="ts">
	import type { PageData } from './$types';
	import Features from '$lib/components/Features.svelte';
	import Footer from '$lib/components/Footer.svelte';
	import Hero from '$lib/components/Hero.svelte';
	import Nav from '$lib/components/Nav.svelte';
	import RoadmapExplorer from '$lib/components/roadmap/RoadmapExplorer.svelte';
	import Roles from '$lib/components/Roles.svelte';
	import SelfHost from '$lib/components/SelfHost.svelte';
	import Team from '$lib/components/Team.svelte';
	import TerrainDivider from '$lib/components/TerrainDivider.svelte';

	let { data }: { data: PageData } = $props();
	const content = $derived(data.site.content);
</script>

<Nav />
<main id="main-content">
	<Hero hero={content.hero} />
	<TerrainDivider />
	<Features section={content.features.section} items={content.features.items} />
	<Roles section={content.roles.section} server={content.roles.server} cards={content.roles.cards} />
	<SelfHost content={content.selfHost} />
	<RoadmapExplorer section={content.roadmap.section} tracks={data.site.tracks} />
	<TerrainDivider />
	<Team
		section={content.team.section}
		label={content.team.label}
		buttonLabel={content.team.buttonLabel}
		buttonHref={content.team.buttonHref}
		members={content.team.members}
	/>
</main>
<Footer />
