<script lang="ts">
	import type { SectionCopy } from '$lib/data/types';

	let { section }: { section: SectionCopy } = $props();
</script>

<div class="section-heading">
	<p class="section-kicker">{section.kicker}</p>
	<h2 class="section-title">{section.heading}</h2>
	<p class="section-description">{section.description}</p>
</div>
