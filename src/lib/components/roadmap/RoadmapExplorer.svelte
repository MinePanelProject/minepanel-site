<script lang="ts">
	import type { RoadmapTrack, RoadmapUiCopy, SectionCopy } from '$lib/data/types';
	import SectionHeading from '../SectionHeading.svelte';
	import RoadmapTabs from './RoadmapTabs.svelte';
	import RoadmapPanel from './RoadmapPanel.svelte';
	import StatusKey from './StatusKey.svelte';

	let {
		section,
		tracks,
		ui
	}: { section: SectionCopy; tracks: RoadmapTrack[]; ui: RoadmapUiCopy } = $props();
</script>

<section id="roadmap" class="site-section">
	<SectionHeading {section} />
	<RoadmapTabs {tracks} ariaLabel={ui.tabsAria} />
	<div class="roadmap-stage">
		<StatusKey {ui} />
		{#each tracks as track, i (track.key)}
			<RoadmapPanel {track} index={i} {ui} />
		{/each}
	</div>
</section>
