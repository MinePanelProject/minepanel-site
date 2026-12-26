<script lang="ts">
	let { href = '/' }: { href?: string } = $props();
</script>

<a class="brand" {href}>
	<img src="/logo-hero.png" alt="" width="42" height="42" />
	<span class="brand-wordmark">Mine<span>Panel</span></span>
</a>
