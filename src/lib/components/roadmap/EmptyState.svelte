<script lang="ts">
	let {
		title,
		copy,
		tone = 'unavailable'
	}: { title: string; copy: string; tone?: 'planned' | 'unavailable' } = $props();
</script>

<div class="roadmap-empty" data-tone={tone}>
	<p class="roadmap-empty-title">{title}</p>
	<p class="roadmap-empty-copy">{copy}</p>
</div>
