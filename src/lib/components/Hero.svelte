<script lang="ts">
	import type { HeroContent } from '$lib/data/types';
	import Badge from './Badge.svelte';
	import Button from './Button.svelte';

	let { hero }: { hero: HeroContent } = $props();
</script>

<section id="about" class="hero">
	<div class="hero-content">
		<Badge badge={hero.badge} />
		<div class="hero-brand">
			<img class="hero-mark" src="/logo-hero.png" alt="" width="256" height="256" />
			<h1 class="hero-wordmark">Mine<span>Panel</span></h1>
		</div>
		<h2 class="hero-heading">
			{hero.heading} <span>{hero.headingAccent}</span>
		</h2>
		<p class="hero-descriptor">{hero.descriptor}</p>
		<p class="hero-copy">{hero.copy}</p>
		<div class="hero-actions">
			<Button
				label={hero.primaryAction.label}
				href={hero.primaryAction.href}
				tone="primary"
				icon="arrow"
			/>
			<Button
				label={hero.secondaryAction.label}
				href={hero.secondaryAction.href}
				tone="secondary"
				icon="desktop"
			/>
		</div>
		<p class="hero-note">
			{#each hero.note as line, i}
				{#if i > 0}<br />{/if}{line}
			{/each}
		</p>
	</div>
	<div class="hero-scroll">
		<a class="scroll-cue" href="#features" aria-label="Scroll down to core features">
			<svg
				shape-rendering="crispEdges"
				viewBox="0 0 16 16"
				width="36"
				height="36"
				aria-hidden="true"
				fill="currentColor"
			>
				<rect x="7" y="0" width="2" height="6" />
				<rect x="4" y="6" width="8" height="2" />
				<rect x="5" y="8" width="6" height="2" />
				<rect x="6" y="10" width="4" height="2" />
				<rect x="7" y="12" width="2" height="2" />
			</svg>
		</a>
	</div>
</section>
