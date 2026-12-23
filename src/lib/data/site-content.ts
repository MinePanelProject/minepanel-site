import type {
	BadgeContent,
	Feature,
	HeroContent,
	RoadmapTrackCopy,
	RoleCardContent,
	SelfHostContent,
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

const team = teamSource.map(
	(member): TeamMember => ({
		...member,
		avatarSrc: member.avatar ?? `https://avatars.githubusercontent.com/u/${member.githubId}?v=4&size=128`
	})
);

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

const HERO_BADGE: BadgeContent = { label: 'EARLY ACCESS', state: 'planned' };

const HERO: HeroContent = {
	badge: HERO_BADGE,
	heading: 'One panel.',
	headingAccent: 'Two perspectives.',
	descriptor: 'Self-hosted Minecraft server management for admins and players.',
	copy: 'Manage the servers you run. Access the servers you play on. All from one panel, backed by infrastructure you control.',
	primaryAction: { label: 'Deploy MinePanel', href: DEPLOY_HREF },
	secondaryAction: { label: 'Open Web App', href: WEB_APP_URL },
	note: ['Pre-stable release · Requires your own Docker host']
};

const FEATURES: Feature[] = [
	{
		kind: 'deploy',
		heading: 'Deploy with Compose',
		description:
			'Configure your instance, then launch the stack on your own hardware with Docker Compose.'
	},
	{
		kind: 'docker',
		heading: 'Docker-native',
		description:
			'Each Minecraft server runs in its own isolated container, with its own data and lifecycle.'
	},
	{
		kind: 'network',
		heading: 'Multi-backend',
		description:
			'Connect to independent MinePanel installations from the same web app, without a central API.'
	},
	{
		kind: 'roles',
		heading: 'Roles & permissions',
		description:
			'ADMIN, MOD and USER roles, with granular permissions and access policies on each server.'
	},
	{
		kind: 'metrics',
		heading: 'Live host metrics',
		description:
			'The backend streams CPU, memory and disk usage to authorized admins over WebSocket.'
	},
	{
		kind: 'security',
		heading: 'Secure access',
		description:
			'Account sessions, optional TOTP 2FA and Google sign-in, plus rate limiting and Docker guardrails.'
	}
];

const ROLE_CARDS: RoleCardContent[] = [
	{
		role: 'admin',
		title: 'FOR ADMINS & MODS',
		headline: 'Run your servers.',
		description:
			'Operate your server and delegate day-to-day tasks to moderators without handing over full control.',
		available: {
			badge: { label: 'AVAILABLE TODAY', state: 'live' },
			lines: ['Create, start, stop and restart servers', 'Basic server and access controls']
		},
		planned: {
			badge: { label: 'PLANNED EXPERIENCE', state: 'planned' },
			lines: ['Console, backups, files and scheduled tasks', 'Player management, plugins and presets']
		}
	},
	{
		role: 'player',
		title: 'FOR PLAYERS',
		headline: 'Your game, your stats.',
		description:
			'Access the Minecraft servers you play on, with a personal experience tied to each server.',
		available: {
			badge: { label: 'CURRENT EARLY ACCESS', state: 'neutral' },
			lines: ['Basic account access and sign-in.']
		},
		planned: {
			badge: { label: 'PLANNED EXPERIENCE', state: 'planned' },
			lines: ['Personal stats and playtime per server', 'Linked Minecraft identity and notifications']
		}
	}
];

const SELF_HOST: SelfHostContent = {
	section: {
		kicker: 'SELF-HOSTED BY DESIGN',
		heading: 'Your hardware. Your rules.',
		description:
			'The hosted web app connects directly to your backend. Your server data and credentials stay with the infrastructure you control.'
	},
	body: 'The backend, PostgreSQL database and Minecraft containers run on your hardware. Caddy handles HTTPS in the recommended deployment.',
	buttonLabel: 'Deployment guide',
	buttonHref: DEPLOYMENT_GUIDE_URL,
	diagram: {
		webLabel: 'Web panel',
		webUrl: 'app.minepanel.xyz',
		linkLabel: 'Direct HTTPS / WebSocket',
		hardwareLabel: 'YOUR HARDWARE',
		hardwareName: 'MinePanel backend + database',
		containers: ['Survival SMP', 'Creative']
	}
};

const ROADMAP_TRACKS: Record<'backend' | 'web' | 'mobile', RoadmapTrackCopy> = {
	backend: {
		label: 'Backend',
		subtitle: 'Core API',
		panelTitle: 'Backend development',
		panelSubtitle: 'Backend first · Core operations underway',
		emptyTitle: '[ ROADMAP DATA UNAVAILABLE ]',
		emptyCopy: 'The backend roadmap could not be loaded. Refresh the page to try again.',
		sourceUrl: `${MINEPANEL_REPOSITORIES.backend}/blob/master/roadmap.json`
	},
	web: {
		label: 'Web app',
		subtitle: 'PWA',
		panelTitle: 'Web app development',
		panelSubtitle: 'Current foundation · Full experience planned',
		emptyTitle: '[ ROADMAP DATA UNAVAILABLE ]',
		emptyCopy: 'The web app roadmap could not be loaded. Refresh the page to try again.',
		sourceUrl: `${MINEPANEL_REPOSITORIES.webApp}/blob/master/roadmap.json`
	},
	mobile: {
		label: 'Mobile',
		subtitle: 'Native app',
		panelTitle: 'Mobile app development',
		panelSubtitle: 'Native client roadmap',
		emptyTitle: 'Mobile app · Planned',
		emptyCopy:
			'A native experience for admins and players will build on the same backend after the web app. A detailed public mobile roadmap has not been published yet.',
		sourceUrl: `${MINEPANEL_REPOSITORIES.organization}/minepanel-mobile/blob/master/roadmap.json`
	}
};

export const SITE_CONTENT = {
	metadata: {
		title: 'MinePanel — Self-Hosted Minecraft Server Management for Admins and Players',
		seoDescription:
			'Self-hosted Minecraft server management for admins and players. Run the backend, database, and Minecraft servers on your own hardware with Docker.'
	},
	hero: HERO,
	features: {
		section: {
			kicker: 'WHAT MAKES IT MINEPANEL',
			heading: 'Core Features',
			description:
				'The infrastructure and backend foundations are already in place. The web app is early access, so not every backend capability is exposed in the panel yet.'
		},
		items: FEATURES
	},
	roles: {
		section: {
			kicker: 'THE EXPERIENCE',
			heading: 'Same server. Different tools.',
			description: 'The same Minecraft server is a different workspace depending on your role.'
		},
		server: { name: 'Survival SMP', caption: 'One example server, two roles' },
		cards: ROLE_CARDS
	},
	selfHost: SELF_HOST,
	roadmap: {
		section: {
			kicker: 'BUILT IN THE OPEN',
			heading: 'Roadmap',
			description: 'Follow the project by surface. Select a roadmap and expand a phase to explore its progress.'
		},
		tracks: ROADMAP_TRACKS
	},
	team: {
		section: {
			kicker: 'OPEN SOURCE',
			heading: 'Build on your own terms.',
			description:
				'MinePanel is free and open source under the MIT license. Explore the code, report issues or contribute to the project.'
		},
		label: 'THE TEAM',
		buttonLabel: 'Explore on GitHub',
		buttonHref: MINEPANEL_REPOSITORIES.organization,
		members: team
	},
	footer: {
		description: ['Self-hosted Minecraft server management', 'for admins and players.'],
		projectHeading: 'PROJECT',
		legalHeading: 'LEGAL',
		backToTop: 'Back to top',
		disclaimer:
			'Not affiliated with Mojang Studios or Microsoft. Minecraft is a trademark of Mojang Synergies AB.'
	}
} satisfies SiteContent;
