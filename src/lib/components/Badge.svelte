<script lang="ts">
	import type { BadgeContent } from '$lib/data/types';

	let { badge }: { badge: BadgeContent } = $props();
</script>

<span class="badge" data-state={badge.state}>{badge.label}</span>
