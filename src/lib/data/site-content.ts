import type { Feature, SiteContent, SiteTeamMember, StackEntry, TeamMember } from './types';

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

export const MINEPANEL_REPOSITORIES = {
	organization: 'https://github.com/MinePanelProject',
	backend: 'https://github.com/MinePanelProject/minepanel-backend',
	dashboard: 'https://github.com/MinePanelProject/minepanel-pwa',
	site: 'https://github.com/MinePanelProject/minepanel-site'
} as const;

export const SITE_CONTENT = {
	metadata: {
		title: 'MinePanel - Self-Hosted Minecraft Server Manager',
		tagline: 'Self-hosted Minecraft server management, the right way.',
		description:
			'A single <code>docker compose up</code> brings up the entire stack on your own machine. No required hosted control plane, no cloud lock-in. Full control.',
		seoDescription:
			'Self-hosted Minecraft server management panel. Run the backend, database, and Minecraft servers on your own hardware with Docker.',
		heroDescription: {
			before: 'A single ',
			command: 'docker compose up',
			after: ' brings up the stack on your own machine. No cloud lock-in. Full control.'
		}
	},
	githubHref: MINEPANEL_REPOSITORIES.organization,
	features: [
		{
			icon: '⚡',
			title: 'One-Command Deploy',
			description:
				'The full stack - backend, database and MC servers - runs on your hardware with a single command. No required hosted control plane, no cloud lock-in.',
			coming: false,
			accent: null
		},
		{
			icon: '🐳',
			title: 'Docker-Native',
			description:
				'Each Minecraft server runs in its own isolated container, controlled through a local Docker socket (rootful by default; rootless via DOCKER_SOCKET).',
			coming: false,
			accent: null
		},
		{
			icon: '🔗',
			title: 'Multi-Backend',
			description:
				'The hosted PWA discovers independent self-hosted backends. Cross-origin auth uses HttpOnly CHIPS Partitioned cookies coordinated with Web Locks on supported browsers; PKCE remains only a possible future compatibility option.',
			coming: false,
			accent: null
		},
		{
			icon: '🛡️',
			title: 'Role System',
			description:
				'Three roles: ADMIN, MOD, USER. MODs get granular per-server permissions without full admin access - built-in PBAC.',
			coming: false,
			accent: null
		},
		{
			icon: '📡',
			title: 'Real-Time Events',
			description:
				'Host metrics (CPU, RAM, disk) pushed to admins via WebSocket. Live per-server stats, console logs, and player events land in later phases.',
			coming: false,
			accent: null
		},
		{
			icon: '🔒',
			title: 'Security First',
			description:
				'JWT via HttpOnly cookies, rate limiting, Helmet security headers, input validation, and Docker socket guardrails.',
			coming: false,
			accent: null
		},
		{
			icon: '📱',
			title: 'Mobile App',
			description:
				'KMP app for iOS and Android. Not just for admins - players get their own portal: server status, access requests, push notifications, and profile.',
			coming: true,
			accent: 'aqua'
		},
		{
			icon: '👤',
			title: 'Player Portal',
			description:
				'Unlike other MC panels, MinePanel is built for players too. Server discovery and access requests already exist; the richer player portal - Minecraft profile, playtime, and notifications - arrives in later phases.',
			coming: true,
			accent: 'yellow'
		}
	] satisfies Feature[],
	stack: [
		{ label: 'TypeScript 5', type: 'lang' },
		{ label: 'NestJS v11', type: 'lang' },
		{ label: 'Bun 1.3', type: 'lang' },
		{ label: 'PostgreSQL 16', type: 'db' },
		{ label: 'Drizzle ORM', type: 'db' },
		{ label: 'Docker / Dockerode', type: 'infra' },
		{ label: 'Caddy (auto-HTTPS)', type: 'infra' },
		{ label: 'JWT · HttpOnly Cookies', type: 'auth' },
		{ label: '2FA · TOTP', type: 'auth' },
		{ label: 'Socket.IO (WebSocket)', type: 'lang' },
		{ label: 'Helmet · Throttler', type: 'auth' },
		{ label: 'RCON via docker exec (rcon-cli)', type: 'infra' },
		{ label: 'GitHub Actions CI/CD', type: 'infra' }
	] satisfies StackEntry[],
	team
} satisfies SiteContent;
