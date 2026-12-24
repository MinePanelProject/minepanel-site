<script lang="ts">
	import type { RoadmapTrack, RoadmapUiCopy } from '$lib/data/types';
	import EmptyState from './EmptyState.svelte';
	import Phase from './Phase.svelte';

	let {
		track,
		index,
		ui
	}: { track: RoadmapTrack; index: number; ui: RoadmapUiCopy } = $props();
	const completed = $derived(
		track.phases ? track.phases.filter((phase) => phase.status === 'done').length : 0
	);
</script>

<div
	class="roadmap-panel"
	id="roadmap-panel-{track.key}"
	role="tabpanel"
	aria-labelledby="roadmap-tab-{track.key}"
	hidden={index !== 0}
>
	{#if track.phases}
		<div class="roadmap-overview">
			<div>
				<p class="roadmap-overview-title">{track.panelTitle}</p>
				<p class="roadmap-overview-sub">{track.panelSubtitle}</p>
			</div>
			<p class="roadmap-metric">
				<strong>{completed}/{track.phases.length}</strong> {ui.phasesCompleted}
			</p>
		</div>
		<div class="roadmap-phase-list">
			{#each track.phases as phase, i (phase.id)}
				<Phase {phase} index={i} {ui} />
			{/each}
		</div>
		<div class="roadmap-foot">
			<span>{track.sourceNote}</span>
			{#if track.sourceUrl}
				<a class="text-link" href={track.sourceUrl} target="_blank" rel="noopener"
					>{ui.sourceOnGitHub}</a
				>
			{/if}
		</div>
	{:else}
		<EmptyState
			title={track.emptyTitle}
			copy={track.emptyCopy}
			tone={track.key === 'mobile' ? 'planned' : 'unavailable'}
		/>
	{/if}
</div>
