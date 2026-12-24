<script lang="ts">
	import type { RoadmapUiCopy } from '$lib/data/types';

	let { ui }: { ui: RoadmapUiCopy } = $props();
</script>

<ul class="roadmap-statuskey" aria-label={ui.statusAria}>
	<li>
		<span class="status-marker status-marker--done" aria-hidden="true">■</span> {ui.statusDone}
	</li>
	<li>
		<span class="status-marker status-marker--wip" aria-hidden="true">■</span> {ui.statusInProgress}
	</li>
	<li>
		<span class="status-marker status-marker--future" aria-hidden="true">■</span> {ui.statusFuture}
	</li>
</ul>
