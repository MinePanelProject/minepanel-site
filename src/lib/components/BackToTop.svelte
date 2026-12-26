<script lang="ts">
	let { label }: { label: string } = $props();
</script>

<button type="button" class="back-to-top" aria-label={label} hidden>
	<svg
		viewBox="0 0 16 16"
		width="20"
		height="20"
		fill="currentColor"
		shape-rendering="crispEdges"
		aria-hidden="true"
	>
		<rect x="7" y="2" width="2" height="2" />
		<rect x="5" y="4" width="6" height="2" />
		<rect x="3" y="6" width="10" height="2" />
		<rect x="7" y="4" width="2" height="10" />
	</svg>
</button>
