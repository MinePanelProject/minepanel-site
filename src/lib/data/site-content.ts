import { getMessages } from '$lib/i18n/messages';
import type { Locale } from '$lib/i18n/locales';
import type {
	Feature,
	FeatureKind,
	NavCopy,
	RoleCardContent,
	RoadmapKey,
	SiteContent,
	SiteTeamMember,
	TeamMember
} from './types';

const teamSource = [
	{
		name: 'Cristian',
		username: 'okazakee',
		role: 'Founder / Full-stack',
		github: 'https://github.com/okazakee',
		githubId: 17621558
	},
	{
		name: 'Aether',
		username: 'Aether-V',
		role: 'AI Engineer',
		// GitHub account Aether-V is currently suspended: the link starts resolving once restored.
		// Its GitHub avatar is still the stale one: serve the new Aether logo locally and add
		// `githubId: 336262835` back once the account is unbanned.
		github: 'https://github.com/Aether-V',
		avatar: '/aether-logo.png'
	}
] satisfies SiteTeamMember[];

const FEATURE_KINDS: FeatureKind[] = ['deploy', 'docker', 'network', 'roles', 'metrics', 'security'];

export const SITE_URL = 'https://minepanel.xyz';
export const WEB_APP_URL = 'https://app.minepanel.xyz';

export const MINEPANEL_REPOSITORIES = {
	organization: 'https://github.com/MinePanelProject',
	backend: 'https://github.com/MinePanelProject/minepanel-backend',
	webApp: 'https://github.com/MinePanelProject/minepanel-pwa',
	site: 'https://github.com/MinePanelProject/minepanel-site'
} as const;

export const DEPLOY_HREF = `${MINEPANEL_REPOSITORIES.backend}#quick-deploy`;
export const DEPLOYMENT_GUIDE_URL = `${MINEPANEL_REPOSITORIES.backend}/blob/master/docs/deployment.md`;
export const LICENSE_URL = `${MINEPANEL_REPOSITORIES.site}/blob/main/LICENSE`;

const NAV_COPY: NavCopy = {
	ariaLabel: 'Main navigation',
	overview: 'Overview',
	features: 'Features',
	roles: 'Admins & Players',
	selfhost: 'Self-hosting',
	roadmap: 'Roadmap',
	team: 'Team',
	github: 'GitHub',
	openNavigation: 'Open navigation',
	closeNavigation: 'Close navigation',
	selectLanguage: 'Select language',
	availableLanguages: 'Available languages',
	continentEurope: 'Europe',
	continentAsia: 'Asia'
};

const ROADMAP_SOURCE_URLS: Record<RoadmapKey, string> = {
	backend: `${MINEPANEL_REPOSITORIES.backend}/blob/master/roadmap.json`,
	web: `${MINEPANEL_REPOSITORIES.webApp}/blob/master/roadmap.json`,
	mobile: `${MINEPANEL_REPOSITORIES.organization}/minepanel-mobile/blob/master/roadmap.json`
};

function buildSiteContent(locale: Locale): SiteContent {
	const messages = getMessages(locale);
	const team: TeamMember[] = teamSource.map((member) => ({
		...member,
		avatarSrc: member.avatar ?? `https://avatars.githubusercontent.com/u/${member.githubId}?v=4&size=128`
	}));

	const features: Feature[] = FEATURE_KINDS.map((kind) => ({
		kind,
		heading: messages.features.items[kind].heading,
		description: messages.features.items[kind].description
	}));

	const roleCard = (role: 'admin' | 'player', availableState: 'live' | 'neutral'): RoleCardContent => {
		const copy = messages.roles.cards[role];
		return {
			role,
			title: copy.title,
			headline: copy.headline,
			description: copy.description,
			available: {
				badge: { label: copy.availableBadge, state: availableState },
				lines: [...copy.availableLines]
			},
			planned: {
				badge: { label: copy.plannedBadge, state: 'planned' },
				lines: [...copy.plannedLines]
			}
		};
	};

	const tracks = (['backend', 'web', 'mobile'] as const).reduce(
		(acc, key) => {
			acc[key] = {
				...messages.roadmap.tracks[key],
				sourceUrl: ROADMAP_SOURCE_URLS[key]
			};
			return acc;
		},
		{} as SiteContent['roadmap']['tracks']
	);

	return {
		metadata: { ...messages.metadata },
		nav: NAV_COPY,
		hero: {
			badge: { label: messages.hero.badge, state: 'planned' },
			heading: messages.hero.heading,
			headingAccent: messages.hero.headingAccent,
			descriptor: messages.hero.descriptor,
			copy: messages.hero.copy,
			primaryAction: { label: messages.hero.primaryAction, href: DEPLOY_HREF },
			secondaryAction: { label: messages.hero.secondaryAction, href: WEB_APP_URL },
			note: [...messages.hero.note],
			scrollLabel: messages.hero.scrollLabel
		},
		features: {
			section: { ...messages.features.section },
			items: features
		},
		roles: {
			section: { ...messages.roles.section },
			server: { ...messages.roles.server },
			cards: [roleCard('admin', 'live'), roleCard('player', 'neutral')]
		},
		selfHost: {
			section: { ...messages.selfHost.section },
			body: messages.selfHost.body,
			buttonLabel: messages.selfHost.buttonLabel,
			buttonHref: DEPLOYMENT_GUIDE_URL,
			diagram: {
				...messages.selfHost.diagram,
				containers: [...messages.selfHost.diagram.containers]
			}
		},
		roadmap: {
			section: { ...messages.roadmap.section },
			tracks,
			ui: {
				tabsAria: messages.roadmap.tabsAria,
				statusAria: messages.roadmap.statusAria,
				statusDone: messages.roadmap.statusDone,
				statusInProgress: messages.roadmap.statusInProgress,
				statusFuture: messages.roadmap.statusFuture,
				phasesCompleted: messages.roadmap.phasesCompleted,
				sourceOnGitHub: messages.roadmap.sourceOnGitHub,
				phaseCompletion: messages.roadmap.phaseCompletion,
				percentComplete: messages.roadmap.percentComplete,
				phaseCount: messages.roadmap.phaseCount,
				phaseCountPlural: messages.roadmap.phaseCountPlural,
				planned: messages.roadmap.planned,
				unavailable: messages.roadmap.unavailable,
				statusDoneBadge: messages.roadmap.statusDoneBadge,
				statusWipBadge: messages.roadmap.statusWipBadge,
				statusPlannedBadge: messages.roadmap.statusPlannedBadge,
				statusFutureBadge: messages.roadmap.statusFutureBadge,
				snapshot: messages.roadmap.snapshot,
				snapshotWithDate: messages.roadmap.snapshotWithDate
			}
		},
		team: {
			section: { ...messages.team.section },
			label: messages.team.label,
			buttonLabel: messages.team.buttonLabel,
			buttonHref: MINEPANEL_REPOSITORIES.organization,
			members: team
		},
		footer: { ...messages.footer }
	};
}

export const SITE_CONTENT = buildSiteContent('en');

const CONTENT_CACHE: Partial<Record<Locale, SiteContent>> = { en: SITE_CONTENT };

export function getSiteContent(locale: Locale): SiteContent {
	const cached = CONTENT_CACHE[locale];
	if (cached) return cached;
	const content = buildSiteContent(locale);
	CONTENT_CACHE[locale] = content;
	return content;
}
