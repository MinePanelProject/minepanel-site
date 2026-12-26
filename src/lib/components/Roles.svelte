<script lang="ts">
	import type { RoleCardContent, SectionCopy } from '$lib/data/types';
	import SectionHeading from './SectionHeading.svelte';
	import RoleCard from './RoleCard.svelte';

	let {
		section,
		server,
		cards
	}: {
		section: SectionCopy;
		server: { name: string; caption: string };
		cards: RoleCardContent[];
	} = $props();
</script>

<section id="roles" class="roles-section">
	<SectionHeading {section} />
	<div class="role-server">
		<svg aria-hidden="true" width="48" height="48" viewBox="0 0 16 16" shape-rendering="crispEdges">
			<path d="M1 1h14v14H1z" fill="#28742C" />
			<path d="M2 2h12v5H2zm0 7h12v5H2z" fill="#192d1c" />
			<path d="M3 3h2v2H3zm0 7h2v2H3z" fill="#55ff55" />
			<path d="M7 4h6v1H7zm0 7h6v1H7z" fill="#8ebf91" />
		</svg>
		<div>
			<p class="role-server-name">{server.name}</p>
			<p class="role-server-caption">{server.caption}</p>
		</div>
	</div>
	<div class="role-branches" aria-hidden="true"></div>
	<div class="role-grid">
		{#each cards as card (card.role)}
			<RoleCard {card} />
		{/each}
	</div>
</section>
