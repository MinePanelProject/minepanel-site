<script lang="ts">
	import type { Phase as PhaseModel, RoadmapUiCopy } from '$lib/data/types';

	let {
		phase,
		index,
		ui
	}: { phase: PhaseModel; index: number; ui: RoadmapUiCopy } = $props();
	const progressLabel = $derived(
		phase.progressLabel ?? ui.percentComplete.replace('{progress}', String(phase.progress ?? 0))
	);
</script>

<details class="phase" data-state={phase.status} open={!phase.collapsed}>
	<summary class="phase-summary">
		<span class="phase-num">{index + 1}</span>
		<span class="phase-title">
			<span class="phase-label">{phase.label}</span>
			<span class="phase-heading">{phase.name}</span>
		</span>
		<span class="phase-status">{phase.badge}</span>
		<svg
			class="phase-chevron"
			viewBox="0 0 16 16"
			width="18"
			height="18"
			fill="currentColor"
			aria-hidden="true"
			shape-rendering="crispEdges"
		>
			<path d="M2 4h12v3h-2v2h-2v2H8v2H6v-2H4V9H2z" />
		</svg>
	</summary>
	<div class="phase-content">
		<p class="phase-description">{phase.description}</p>
		{#if phase.progress !== null}
			<div class="progress">
				<div class="progress-copy">
					<span>{progressLabel}</span>
					<strong>{phase.progress}%</strong>
				</div>
				<progress max="100" value={phase.progress} aria-label={ui.phaseCompletion}
					>{phase.progress}%</progress
				>
			</div>
		{/if}
		{#if phase.items.length > 0}
			<ul class="phase-items">
				{#each phase.items as item}
					<li class={item.done ? 'is-done' : ''}>{item.text}</li>
				{/each}
			</ul>
		{/if}
	</div>
</details>
