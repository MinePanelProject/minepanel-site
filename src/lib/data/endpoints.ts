export const ROADMAP_BASE_URL = 'https://raw.githubusercontent.com';

export interface RoadmapUrls {
	backend: string;
	web: string;
	mobile: string;
}

export function roadmapUrls(baseUrl: string = ROADMAP_BASE_URL): RoadmapUrls {
	const base = baseUrl.replace(/\/+$/, '');
	return {
		backend: `${base}/MinePanelProject/minepanel-backend/refs/heads/master/roadmap.json`,
		web: `${base}/MinePanelProject/minepanel-pwa/refs/heads/master/roadmap.json`,
		mobile: `${base}/MinePanelProject/minepanel-mobile/refs/heads/master/roadmap.json`
	};
}

export const BACKEND_ROADMAP_URL = roadmapUrls().backend;
export const WEB_APP_ROADMAP_URL = roadmapUrls().web;
export const MOBILE_ROADMAP_URL = roadmapUrls().mobile;
