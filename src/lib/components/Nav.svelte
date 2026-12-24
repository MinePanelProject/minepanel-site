<script lang="ts">
	import type { NavCopy } from '$lib/data/types';
	import type { Locale } from '$lib/i18n/locales';
	import { MINEPANEL_REPOSITORIES } from '$lib/data/site-content';
	import Brand from './Brand.svelte';
	import LanguageSwitch from './LanguageSwitch.svelte';

	let { labels, locale }: { labels: NavCopy; locale: Locale } = $props();

	const sections = $derived([
		{ section: 'about', label: labels.overview, kind: 'home' },
		{ section: 'features', label: labels.features, kind: 'section' },
		{ section: 'roles', label: labels.roles, kind: 'section' },
		{ section: 'selfhost', label: labels.selfhost, kind: 'section' },
		{ section: 'roadmap', label: labels.roadmap, kind: 'section' },
		{ section: 'team', label: labels.team, kind: 'section' }
	] as const);
</script>

<nav
	class="site-nav"
	aria-label={labels.ariaLabel}
	data-state="closed"
	data-current="about"
	data-open-label={labels.openNavigation}
	data-close-label={labels.closeNavigation}
>
	<div class="nav-inner">
		<div class="nav-home">
			<Brand href="#about" />
		</div>
		<div class="nav-lang-mobile">
			<LanguageSwitch {locale} {labels} />
		</div>
		<button
			type="button"
			class="nav-toggle"
			aria-controls="primary-menu"
			aria-expanded="false"
			aria-label={labels.openNavigation}
		>
			<svg
				class="nav-menu-glyph"
				viewBox="0 0 20 20"
				width="20"
				height="20"
				fill="currentColor"
				aria-hidden="true"
				shape-rendering="crispEdges"
			>
				<rect x="2" y="3" width="16" height="3" />
				<rect x="2" y="9" width="16" height="3" />
				<rect x="2" y="15" width="16" height="3" />
			</svg>
			<svg
				class="nav-close-glyph"
				viewBox="0 0 16 16"
				width="20"
				height="20"
				fill="currentColor"
				aria-hidden="true"
				shape-rendering="crispEdges"
			>
				<path
					d="M2 2h3v2h2v2h2V4h2V2h3v3h-2v2h-2v2h2v2h2v3h-3v-2H9v-2H7v2H5v2H2v-3h2V9h2V7H4V5H2z"
				/>
			</svg>
		</button>
		<button
			type="button"
			tabindex="-1"
			class="nav-scrim"
			aria-label={labels.closeNavigation}
		></button>
		<div class="nav-panel" id="primary-menu">
			<div class="nav-sections">
				{#each sections as item (item.section)}
					<a
						class="nav-item"
						href="#{item.section}"
						data-section={item.section}
						data-kind={item.kind}
						aria-current={item.section === 'about' ? 'location' : undefined}
					>
						<span class="nav-item-label">{item.label}</span>
						<svg
							class="nav-item-chevron"
							viewBox="0 0 16 16"
							width="14"
							height="14"
							fill="currentColor"
							aria-hidden="true"
							shape-rendering="crispEdges"
						>
							<path d="M5 2h2v2h2v2h2v4H9v2H7v2H5v-2h2v-2h2V6H7V4H5z" />
						</svg>
					</a>
				{/each}
			</div>
			<div class="nav-resource">
				<div class="nav-lang-desktop">
					<LanguageSwitch {locale} {labels} />
				</div>
				<a
					class="nav-item"
					href={MINEPANEL_REPOSITORIES.organization}
					target="_blank"
					rel="noopener"
					data-section="github"
					data-kind="external"
				>
					<span class="nav-item-label">{labels.github}</span>
					<svg
						class="nav-item-external"
						width="14"
						height="14"
						viewBox="0 0 16 16"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="square"
						stroke-linejoin="miter"
						aria-hidden="true"
					>
						<path d="M4 12 12 4M6 4h6v6" />
					</svg>
				</a>
			</div>
		</div>
	</div>
</nav>
