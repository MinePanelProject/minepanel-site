<script lang="ts">
	import type { NavCopy } from '$lib/data/types';
	import { LANGUAGE_GROUPS, LOCALE_INFO, type Locale } from '$lib/i18n/locales';

	let { locale, labels }: { locale: Locale; labels: NavCopy } = $props();
</script>

<details class="language-switch">
	<summary class="language-trigger" aria-label={labels.selectLanguage}>
		<svg
			width="20"
			height="20"
			viewBox="0 0 20 20"
			fill="currentColor"
			shape-rendering="crispEdges"
			aria-hidden="true"
		>
			<path
				d="M6 2h8v2h3v3h1v6h-1v3h-3v2H6v-2H3v-3H2V7h1V4h3zm1 2v3H5V6H4v2h3V4zm4 0v4h2V5h-1V4zm3 1v3h2V6h-1V5zM4 10v3h1v2h2v-5zm5 0v4h2v-4zm4 0v5h2v-2h1v-3zM9 16v-2H8v2zm3 0h1v-2h-1z"
				fill-rule="evenodd"
			/>
		</svg>
		<span>{locale.toUpperCase()}</span>
		<svg
			class="language-chevron"
			width="10"
			height="10"
			viewBox="0 0 10 10"
			fill="currentColor"
			shape-rendering="crispEdges"
			aria-hidden="true"
		>
			<path d="M1 3h2v2h4V3h2v2H7v2H3V5H1z" />
		</svg>
	</summary>
	<div class="language-options" aria-label={labels.availableLanguages}>
		{#each LANGUAGE_GROUPS as group (group.key)}
			<div
				class="language-group"
				role="group"
				aria-label={group.key === 'europe' ? labels.continentEurope : labels.continentAsia}
			>
				<p class="language-group-label">
					{group.key === 'europe' ? labels.continentEurope : labels.continentAsia}
				</p>
				{#each group.codes as code (code)}
					<button
						type="button"
						class="language-option"
						lang={code}
						data-locale={code}
						aria-current={code === locale ? 'true' : undefined}
					>
						<span>{LOCALE_INFO[code].name}</span>
						{#if code === locale}
							<svg
								width="14"
								height="14"
								viewBox="0 0 14 14"
								fill="currentColor"
								shape-rendering="crispEdges"
								aria-hidden="true"
							>
								<path d="M1 6h2v2h2v2h2V8h2V6h2V4h2v2h-2v2H9v2H7v2H5v-2H3V8H1z" />
							</svg>
						{/if}
					</button>
				{/each}
			</div>
		{/each}
	</div>
</details>
