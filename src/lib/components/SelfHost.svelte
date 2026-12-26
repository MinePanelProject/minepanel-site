<script lang="ts">
	import type { SelfHostContent } from '$lib/data/types';
	import SectionHeading from './SectionHeading.svelte';
	import Button from './Button.svelte';

	let { content }: { content: SelfHostContent } = $props();
	const diagram = $derived(content.diagram);
</script>

<section id="selfhost" class="site-section selfhost">
	<div class="selfhost-grid">
		<div>
			<SectionHeading section={content.section} />
			<p class="selfhost-body">{content.body}</p>
			<div class="selfhost-action">
				<Button
					label={content.buttonLabel}
					href={content.buttonHref}
					tone="secondary"
					icon="arrow"
				/>
			</div>
		</div>
		<div class="selfhost-diagram">
			<div class="diagram-web">
				<span class="diagram-web-label">{diagram.webLabel}</span>
				<span class="diagram-web-url">{diagram.webUrl}</span>
			</div>
			<div class="diagram-link"><span>{diagram.linkLabel}</span></div>
			<div class="diagram-hardware">
				<p class="diagram-hardware-label">{diagram.hardwareLabel}</p>
				<p class="diagram-hardware-name">{diagram.hardwareName}</p>
				<div class="diagram-containers">
					{#each diagram.containers as name (name)}
						<div class="container-preview">
							<span>{name}</span>
							<span class="container-preview-type">{diagram.containerType}</span>
						</div>
					{/each}
				</div>
			</div>
		</div>
	</div>
</section>
