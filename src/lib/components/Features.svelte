<script lang="ts">
	import type { Feature, SectionCopy } from '$lib/data/types';
	import SectionHeading from './SectionHeading.svelte';

	let { section, items }: { section: SectionCopy; items: Feature[] } = $props();
</script>

<section id="features" class="core-section">
	<SectionHeading {section} />
	<div class="core-grid">
		{#each items as feature (feature.kind)}
			<article class="core-feature" data-kind={feature.kind}>
				<div class="core-icon" aria-hidden="true">
					{#if feature.kind === 'deploy'}
						<svg
							viewBox="0 0 16 16"
							width="36"
							height="36"
							fill="currentColor"
							shape-rendering="crispEdges"
						>
							<path d="M7 1h5L9 6h4l-7 9 2-6H3z" />
						</svg>
					{:else if feature.kind === 'docker'}
						<svg
							viewBox="0 0 16 16"
							width="36"
							height="36"
							fill="currentColor"
							shape-rendering="crispEdges"
						>
							<path d="M2 2h12v4H2zm0 5h12v4H2zm0 5h12v3H2z" />
							<path fill="var(--surface)" d="M4 3h2v2H4zm0 5h2v2H4zm0 5h2v1H4z" />
						</svg>
					{:else if feature.kind === 'network'}
						<svg
							viewBox="0 0 16 16"
							width="36"
							height="36"
							fill="currentColor"
							shape-rendering="crispEdges"
						>
							<path d="M6 0h4v4H6zm1 4h2v4h5v2h-5v2H7v-2H2V8h5zM0 10h4v5H0zm12 0h4v5h-4z" />
						</svg>
					{:else if feature.kind === 'roles'}
						<svg
							viewBox="0 0 16 16"
							width="36"
							height="36"
							fill="currentColor"
							shape-rendering="crispEdges"
						>
							<path d="M3 1h10v2h2v7h-2v2h-2v2H9v2H7v-2H5v-2H3v-2H1V3h2z" />
							<path fill="var(--surface)" d="M7 4h2v2h3v2H9v4H7V8H4V6h3z" />
						</svg>
					{:else if feature.kind === 'metrics'}
						<svg
							viewBox="0 0 16 16"
							width="36"
							height="36"
							fill="currentColor"
							shape-rendering="crispEdges"
						>
							<path d="M1 1h14v14H1zm2 2v10h10V3z" />
							<path d="M4 10h2V8h2V6h2v3h2v2H8V8H6v3H4z" />
						</svg>
					{:else}
						<svg
							viewBox="0 0 16 16"
							width="36"
							height="36"
							fill="currentColor"
							shape-rendering="crispEdges"
						>
							<path d="M5 1h6v2h2v5h2v7H1V8h2V3h2zm0 3v4h6V4H5z" />
							<path fill="var(--surface)" d="M7 10h2v3H7z" />
						</svg>
					{/if}
				</div>
				<h3>{feature.heading}</h3>
				<p>{feature.description}</p>
			</article>
		{/each}
	</div>
</section>
