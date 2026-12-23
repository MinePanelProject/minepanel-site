<script lang="ts">
	import type { RoadmapTrack, SectionCopy } from '$lib/data/types';
	import SectionHeading from '../SectionHeading.svelte';
	import RoadmapTabs from './RoadmapTabs.svelte';
	import RoadmapPanel from './RoadmapPanel.svelte';
	import StatusKey from './StatusKey.svelte';

	let { section, tracks }: { section: SectionCopy; tracks: RoadmapTrack[] } = $props();
</script>

<section id="roadmap" class="site-section">
	<SectionHeading {section} />
	<RoadmapTabs {tracks} />
	<div class="roadmap-stage">
		<StatusKey />
		{#each tracks as track, i (track.key)}
			<RoadmapPanel {track} index={i} />
		{/each}
	</div>
</section>
