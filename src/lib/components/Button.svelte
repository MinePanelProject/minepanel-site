<script lang="ts">
	let {
		label,
		href,
		tone = 'primary',
		icon = 'none'
	}: {
		label: string;
		href: string;
		tone?: 'primary' | 'secondary';
		icon?: 'none' | 'arrow' | 'desktop';
	} = $props();
</script>

<a class="btn" href={href} data-tone={tone} target="_blank" rel="noopener">
	{#if icon === 'arrow'}
		<svg
			viewBox="0 0 16 16"
			width="16"
			height="16"
			fill="none"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="square"
			stroke-linejoin="miter"
			aria-hidden="true"
		>
			<path d="M2 8h12M9 3l5 5-5 5" />
		</svg>
	{:else if icon === 'desktop'}
		<svg
			viewBox="0 0 16 16"
			width="16"
			height="16"
			fill="none"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="square"
			aria-hidden="true"
		>
			<rect x="2" y="2" width="12" height="9" />
			<path d="M5 14h6M8 11v3" />
		</svg>
	{/if}
	<span>{label}</span>
</a>
