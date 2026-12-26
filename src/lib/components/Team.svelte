<script lang="ts">
	import type { SectionCopy, TeamMember } from '$lib/data/types';
	import SectionHeading from './SectionHeading.svelte';
	import Button from './Button.svelte';

	let {
		section,
		label,
		buttonLabel,
		buttonHref,
		members
	}: {
		section: SectionCopy;
		label: string;
		buttonLabel: string;
		buttonHref: string;
		members: TeamMember[];
	} = $props();
</script>

<section id="team" class="team-section">
	<div>
		<SectionHeading {section} />
		<div class="team-actions">
			<Button label={buttonLabel} href={buttonHref} tone="primary" />
		</div>
	</div>
	<div class="team-people">
		<p class="team-label">{label}</p>
		<div class="team-list">
			{#each members as member (member.name)}
				<svelte:element
					this={member.github ? 'a' : 'div'}
					class="team-member"
					href={member.github || undefined}
					target={member.github ? '_blank' : undefined}
					rel={member.github ? 'noopener' : undefined}
				>
					<img
						class="team-avatar"
						src={member.avatarSrc}
						width="56"
						height="56"
						alt=""
						loading="lazy"
					/>
					<span class="team-info">
						<span class="team-name">{member.name}</span>
						<span class="team-role">@{member.username} · {member.role}</span>
					</span>
				</svelte:element>
			{/each}
		</div>
	</div>
</section>
