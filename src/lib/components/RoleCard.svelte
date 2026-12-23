<script lang="ts">
	import type { RoleCardContent } from '$lib/data/types';
	import Badge from './Badge.svelte';

	let { card }: { card: RoleCardContent } = $props();
</script>

<article class="role-card" data-role={card.role}>
	<div>
		<div class="role-title">
			{#if card.role === 'admin'}
				<svg
					class="role-icon"
					aria-hidden="true"
					width="28"
					height="28"
					viewBox="0 0 16 16"
					fill="currentColor"
					shape-rendering="crispEdges"
				>
					<path d="M3 1h10v2h2v7h-2v2h-2v2H9v1H7v-1H5v-2H3v-2H1V3h2z" />
					<path fill="var(--surface)" d="M7 4h2v2h3v2H9v4H7V8H4V6h3z" />
				</svg>
			{:else}
				<svg
					class="role-icon"
					aria-hidden="true"
					width="28"
					height="28"
					viewBox="0 0 16 16"
					fill="currentColor"
					shape-rendering="crispEdges"
				>
					<path d="M4 1h8v2h2v8h-2v2H4v-2H2V3h2zM1 14h14v2H1z" />
					<path fill="var(--surface)" d="M4 5h2v2H4zm6 0h2v2h-2zm-4 4h4v1H6z" />
				</svg>
			{/if}
			<span>{card.title}</span>
		</div>
		<h3 class="role-headline">{card.headline}</h3>
	</div>
	<p class="role-description">{card.description}</p>
	<div class="role-details">
		<div class="role-group">
			<Badge badge={card.available.badge} />
			<p class="role-lines">
				{#each card.available.lines as line, i}
					{#if i > 0}<br />{/if}{line}
				{/each}
			</p>
		</div>
		<div class="role-group role-group--planned">
			<Badge badge={card.planned.badge} />
			<p class="role-lines">
				{#each card.planned.lines as line, i}
					{#if i > 0}<br />{/if}{line}
				{/each}
			</p>
		</div>
	</div>
</article>
