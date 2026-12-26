export type BadgeState = 'live' | 'planned' | 'neutral';

export interface BadgeContent {
	label: string;
	state: BadgeState;
}

export interface SectionCopy {
	kicker: string;
	heading: string;
	description: string;
}

export type FeatureKind = 'deploy' | 'docker' | 'network' | 'roles' | 'metrics' | 'security';

export interface Feature {
	kind: FeatureKind;
	heading: string;
	description: string;
}

export interface RoleGroup {
	badge: BadgeContent;
	lines: string[];
}

export interface RoleCardContent {
	role: 'admin' | 'player';
	title: string;
	headline: string;
	description: string;
	available: RoleGroup;
	planned: RoleGroup;
}

export interface HeroAction {
	label: string;
	href: string;
}

export interface HeroContent {
	badge: BadgeContent;
	heading: string;
	headingAccent: string;
	descriptor: string;
	copy: string;
	primaryAction: HeroAction;
	secondaryAction: HeroAction;
	note: string[];
	scrollLabel: string;
}

export interface SelfHostContent {
	section: SectionCopy;
	body: string;
	buttonLabel: string;
	buttonHref: string;
	diagram: {
		webLabel: string;
		webUrl: string;
		linkLabel: string;
		hardwareLabel: string;
		hardwareName: string;
		containers: string[];
		containerType: string;
	};
}

export interface SiteTeamMember {
	name: string;
	username: string;
	role: string;
	/** GitHub profile URL; empty when the member has no linked profile */
	github: string;
	/** GitHub numeric id for the GitHub-hosted avatar; omitted when a local asset is used */
	githubId?: number;
	/** same-origin avatar asset under `static/`, used instead of the GitHub avatar */
	avatar?: string;
}

export interface TeamMember extends SiteTeamMember {
	/** GitHub avatar URL, or the same-origin asset from `avatar` */
	avatarSrc: string;
}

export interface SiteMetadata {
	title: string;
	seoDescription: string;
}

export interface NavCopy {
	ariaLabel: string;
	overview: string;
	features: string;
	roles: string;
	selfhost: string;
	roadmap: string;
	team: string;
	github: string;
	openNavigation: string;
	closeNavigation: string;
	selectLanguage: string;
	availableLanguages: string;
	continentEurope: string;
	continentAsia: string;
}

export interface RoadmapUiCopy {
	tabsAria: string;
	statusAria: string;
	statusDone: string;
	statusInProgress: string;
	statusFuture: string;
	phasesCompleted: string;
	sourceOnGitHub: string;
	phaseCompletion: string;
	percentComplete: string;
	phaseCount: string;
	phaseCountPlural: string;
	planned: string;
	unavailable: string;
	statusDoneBadge: string;
	statusWipBadge: string;
	statusPlannedBadge: string;
	statusFutureBadge: string;
	snapshot: string;
	snapshotWithDate: string;
}

export type RoadmapKey = 'backend' | 'web' | 'mobile';

export interface RoadmapTrackCopy {
	/** short label shown on the tab */
	label: string;
	/** descriptor under the tab label */
	subtitle: string;
	/** heading used above the phase list when data is available */
	panelTitle: string;
	/** editorial line paired with the panel heading */
	panelSubtitle: string;
	emptyTitle: string;
	emptyCopy: string;
	sourceUrl: string;
}

export interface SiteContent {
	metadata: SiteMetadata;
	nav: NavCopy;
	hero: HeroContent;
	features: {
		section: SectionCopy;
		items: Feature[];
	};
	roles: {
		section: SectionCopy;
		server: {
			name: string;
			caption: string;
		};
		cards: RoleCardContent[];
	};
	selfHost: SelfHostContent;
	roadmap: {
		section: SectionCopy;
		tracks: Record<RoadmapKey, RoadmapTrackCopy>;
		ui: RoadmapUiCopy;
	};
	team: {
		section: SectionCopy;
		label: string;
		buttonLabel: string;
		buttonHref: string;
		members: TeamMember[];
	};
	footer: {
		description: string[];
		projectHeading: string;
		legalHeading: string;
		backToTop: string;
		disclaimer: string;
		github: string;
		documentation: string;
		webApp: string;
		license: string;
		privacy: string;
	};
}

export interface PhaseItem {
	text: string;
	done: boolean;
}

export type PhaseStatus = 'done' | 'wip' | 'planned' | 'future';

export interface Phase {
	id: string;
	label: string;
	name: string;
	status: PhaseStatus;
	badge: string;
	description: string;
	items: PhaseItem[];
	progress: number | null;
	progressLabel: string | null;
	collapsed: boolean;
}

export interface RoadmapTrack extends RoadmapTrackCopy {
	key: RoadmapKey;
	/** tab count, e.g. "10 PHASES" or "PLANNED" */
	stateText: string;
	/** source note shown under the phase list when data is available */
	sourceNote: string;
	/** null = render the track's empty state */
	phases: Phase[] | null;
}

export interface SiteData {
	content: SiteContent;
	tracks: RoadmapTrack[];
}
