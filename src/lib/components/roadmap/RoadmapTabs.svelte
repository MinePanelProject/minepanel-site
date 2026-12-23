<script lang="ts">
	import type { RoadmapTrack } from '$lib/data/types';

	let { tracks }: { tracks: RoadmapTrack[] } = $props();
</script>

<div class="roadmap-tabs" role="tablist" aria-label="Project roadmap">
	{#each tracks as track, i (track.key)}
		<button
			type="button"
			class="roadmap-tab"
			id="roadmap-tab-{track.key}"
			role="tab"
			aria-selected={i === 0}
			aria-controls="roadmap-panel-{track.key}"
			tabindex={i === 0 ? 0 : -1}
		>
			<span class="tab-title">{track.label}</span>
			<span class="tab-sub">{track.subtitle}</span>
			<span class="tab-count">{track.stateText}</span>
		</button>
	{/each}
</div>
