import { test, expect, type Page } from '@playwright/test';
import {
	buildSiteData,
	buildTrack,
	clampProgress,
	normalizeStatus,
	parsePhases,
	parseTrackEnvelope
} from '../src/lib/data/validate';
import {
	BACKEND_ROADMAP_URL,
	MOBILE_ROADMAP_URL,
	WEB_APP_ROADMAP_URL
} from '../src/lib/data/endpoints';
import { getSiteContent, SITE_CONTENT } from '../src/lib/data/site-content';
import { LANGUAGE_GROUPS, LOCALE_CODES, LOCALE_INFO } from '../src/lib/i18n/locales';
import { getMessages } from '../src/lib/i18n/messages';
import {
	translateRoadmapEnvelope,
	type RoadmapTranslationRuntime
} from '../src/lib/i18n/roadmap-translation';

const CAND = 'http://127.0.0.1:8788';
const pageErrors = new WeakMap<Page, string[]>();
// 1x1 transparent PNG; parity must not depend on GitHub avatar availability.
const AVATAR_PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAF/gL+X1L5WQAAAABJRU5ErkJggg==',
	'base64'
);

async function stubRemoteAssets(page: Page) {
	// The analytics origin is exercised as a route stub: preview runs must neither depend on nor
	// send data to the live tracking service. The requests themselves are still asserted below.
	await page.route('https://umami.okazakee.dev/**', (route) => {
		const isScript = route.request().url().endsWith('.js');
		return route.fulfill({
			status: 200,
			contentType: isScript ? 'text/javascript' : 'application/json',
			headers: { 'Access-Control-Allow-Origin': '*' },
			body: isScript ? '' : JSON.stringify({ enabled: false })
		});
	});
	// Avatars stay GitHub-hosted in markup, but the image bytes are stubbed locally.
	await page.route('https://avatars.githubusercontent.com/**', (route) =>
		route.fulfill({ status: 200, contentType: 'image/png', body: AVATAR_PNG })
	);
}

async function ready(page: Page, path = '/') {
	await stubRemoteAssets(page);
	await page.goto(`${CAND}${path}`, { waitUntil: 'networkidle' });
	await page.waitForSelector(path.endsWith('/privacy') ? '.legal-page' : '#features', {
		timeout: 30000
	});
	await page.evaluate(() => document.fonts.ready);
	await page.evaluate(() => {
		document.querySelectorAll('img').forEach((image) => {
			image.loading = 'eager';
			image.setAttribute('loading', 'eager');
		});
	});
}

test.beforeEach(async ({ page }) => {
	const errors: string[] = [];
	pageErrors.set(page, errors);
	page.on('console', (message) => {
		if (message.type() === 'error') errors.push(`console: ${message.text()}`);
	});
	page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
	page.on('requestfailed', (request) => {
		if (!/^https:\/\/(github.com|avatars\.githubusercontent\.com|umami\.okazakee\.dev)\//.test(request.url())) {
			errors.push(`requestfailed: ${request.url()}`);
		}
	});
	page.on('response', (response) => {
		if (
			response.status() >= 400 &&
			!/^https:\/\/(github.com|avatars\.githubusercontent\.com|umami\.okazakee\.dev)\//.test(response.url())
		) {
			errors.push(`${response.status()}: ${response.url()}`);
		}
	});
});

test.afterEach(async ({ page }) => {
	expect(pageErrors.get(page), 'console/page/network errors observed').toEqual([]);
});

test.describe('homepage redesign', () => {
	test('renders the new hero, navigation, and section structure', async ({ page }) => {
		await ready(page);
		await expect(page.locator('.site-nav')).toBeVisible();
		await expect(page.locator('.site-nav .brand-wordmark')).toHaveText('MinePanel');
		await expect(page.locator('.nav-panel .nav-item')).toHaveCount(7);
		await expect(page.locator('.nav-item[data-kind="home"]')).toBeHidden();
		await expect(page.locator('.nav-item[data-kind="external"]')).toHaveText('GitHub');
		await expect(page.locator('.terrain-divider')).toHaveCount(2);

		await expect(page.locator('#about')).toBeVisible();
		await expect(page.locator('.hero .badge')).toHaveText('EARLY ACCESS');
		await expect(page.locator('.hero .badge')).toHaveAttribute('data-state', 'planned');
		await expect(page.locator('h1')).toHaveText('MinePanel');
		await expect(page.locator('.hero-heading')).toHaveText('One panel. Two perspectives.');
		await expect(page.locator('.hero-descriptor')).toHaveText(
			'Self-hosted Minecraft server management for admins and players.'
		);
		await expect(page.locator('.hero-copy')).toContainText(
			'Manage the servers you run. Access the servers you play on.'
		);
		await expect(page.locator('.hero-actions .btn')).toHaveCount(2);
		await expect(page.locator('.hero-actions .btn').first()).toHaveAttribute(
			'href',
			'https://github.com/MinePanelProject/minepanel-backend#quick-deploy'
		);
		await expect(page.locator('.hero-actions .btn').first()).toContainText('Deploy MinePanel');
		await expect(page.locator('.hero-actions .btn').last()).toHaveAttribute(
			'href',
			'https://app.minepanel.xyz'
		);
		await expect(page.locator('.hero-actions .btn').last()).toContainText('Open Web App');
		await expect(page.locator('.hero-note')).toHaveText(
			'Pre-stable release · Requires your own Docker host'
		);
		await expect(page.locator('.hero-note')).not.toContainText('Hosted web app');
		await expect(page.locator('.scroll-cue')).toHaveAttribute('href', '#features');
		await expect(page.locator('.scroll-cue svg rect')).toHaveCount(5);

		for (const id of ['features', 'roles', 'selfhost', 'roadmap', 'team']) {
			await expect(page.locator(`#${id}`)).toBeVisible();
		}
		await expect(page.locator('h1')).toHaveCount(1);
		await expect(page.locator('h2')).toHaveCount(6);
	});

	test('core features grid matches the backend capabilities', async ({ page }) => {
		await ready(page);
		await expect(page.locator('#features .section-kicker')).toHaveText('WHAT MAKES IT MINEPANEL');
		await expect(page.locator('#features .section-title')).toHaveText('Core Features');
		await expect(page.locator('#features')).toContainText(
			'not every backend capability is exposed in the panel yet'
		);
		await expect(page.locator('.core-feature')).toHaveCount(6);
		await expect(page.locator('.core-feature h3')).toHaveText([
			'Deploy with Compose',
			'Docker-native',
			'Multi-backend',
			'Roles & permissions',
			'Live host metrics',
			'Secure access'
		]);
		await expect(page.locator('.core-feature .core-icon svg')).toHaveCount(6);
		const kinds = await page
			.locator('.core-feature')
			.evaluateAll((cards) => cards.map((card) => card.getAttribute('data-kind')));
		expect(kinds).toEqual(['deploy', 'docker', 'network', 'roles', 'metrics', 'security']);
	});

	test('roles section separates available and planned experience', async ({ page }) => {
		await ready(page);
		await expect(page.locator('#roles .section-title')).toHaveText('Same server. Different tools.');
		await expect(page.locator('.role-server')).toContainText('Survival SMP');
		await expect(page.locator('.role-server')).toContainText('One example server, two roles');
		await expect(page.locator('.role-card')).toHaveCount(2);

		const admin = page.locator('.role-card[data-role="admin"]');
		await expect(admin.locator('.role-title')).toHaveText('FOR ADMINS & MODS');
		await expect(admin.locator('.role-headline')).toHaveText('Run your servers.');
		await expect(admin.locator('.badge').nth(0)).toHaveText('AVAILABLE TODAY');
		await expect(admin.locator('.badge').nth(0)).toHaveAttribute('data-state', 'live');
		await expect(admin).toContainText('Create, start, stop and restart servers');
		await expect(admin.locator('.badge').nth(1)).toHaveText('PLANNED EXPERIENCE');
		await expect(admin.locator('.badge').nth(1)).toHaveAttribute('data-state', 'planned');
		await expect(admin).toContainText('Console, backups, files and scheduled tasks');

		const player = page.locator('.role-card[data-role="player"]');
		await expect(player.locator('.role-title')).toHaveText('FOR PLAYERS');
		await expect(player.locator('.role-headline')).toHaveText('Your game, your stats.');
		await expect(player.locator('.badge').nth(0)).toHaveText('CURRENT EARLY ACCESS');
		await expect(player.locator('.badge').nth(0)).toHaveAttribute('data-state', 'neutral');
		await expect(player).toContainText('Basic account access and sign-in.');
		await expect(player).toContainText('Personal stats and playtime per server');
	});

	test('self-hosted architecture diagram and team/footer context', async ({ page }) => {
		await ready(page);
		const selfhost = page.locator('#selfhost');
		await expect(selfhost.locator('.section-kicker')).toHaveText('SELF-HOSTED BY DESIGN');
		await expect(selfhost.locator('.section-title')).toHaveText('Your hardware. Your rules.');
		await expect(selfhost).toContainText('The hosted web app connects directly to your backend.');
		await expect(selfhost.locator('.diagram-web')).toContainText('Web panel');
		await expect(selfhost.locator('.diagram-web')).toContainText('app.minepanel.xyz');
		await expect(selfhost.locator('.diagram-link')).toHaveText('Direct HTTPS / WebSocket');
		await expect(selfhost.locator('.diagram-hardware-label')).toHaveText('YOUR HARDWARE');
		await expect(selfhost.locator('.diagram-hardware-name')).toHaveText(
			'MinePanel backend + database'
		);
		await expect(selfhost.locator('.container-preview')).toHaveCount(2);
		await expect(selfhost.locator('.container-preview').nth(0)).toContainText('Survival SMP');
		await expect(selfhost.locator('.container-preview').nth(0)).toContainText('Docker container');
		await expect(selfhost.locator('.container-preview').nth(1)).toContainText('Creative');
		await expect(selfhost.locator('.btn')).toHaveAttribute(
			'href',
			'https://github.com/MinePanelProject/minepanel-backend/blob/master/docs/deployment.md'
		);

		const team = page.locator('#team');
		await expect(team.locator('.section-title')).toHaveText('Build on your own terms.');
		await expect(team.locator('.team-member')).toHaveCount(2);
		await expect(team.locator('.team-avatar').first()).toHaveCSS('border-top-width', '0px');
		await expect(team.locator('.team-avatar').first()).toHaveCSS('border-radius', '50%');
		await expect(team.locator('.team-name')).toHaveText(['Cristian', 'Aether']);
		await expect(team.locator('.team-role')).toHaveText([
			'@okazakee · Founder / Full-stack',
			'@Aether-V · AI Engineer'
		]);
		await expect(team.locator('.team-actions .btn')).toHaveAttribute(
			'href',
			'https://github.com/MinePanelProject'
		);

		const footer = page.locator('footer');
		await expect(footer).toContainText('Self-hosted Minecraft server management');
		await expect(footer).toContainText('for admins and players.');
		await expect(footer).toContainText('Not affiliated with Mojang Studios or Microsoft.');
		await expect(footer.locator('a[href="/privacy"]')).toHaveCount(1);
		await expect(footer.locator('a[href="#about"]')).toHaveCount(1);
		await expect(footer.locator('a[href="https://app.minepanel.xyz"]')).toHaveCount(1);
		await expect(
			footer.locator(
				'a[href="https://github.com/MinePanelProject/minepanel-site/blob/main/LICENSE"]'
			)
		).toHaveCount(1);
	});

	test('back to top control is icon-only and returns to the top', async ({ page }) => {
		await ready(page);
		const button = page.locator('.back-to-top');
		await expect(button).toBeHidden();
		await expect(button).toHaveText('');
		await expect(button).toHaveAttribute('aria-label', 'Back to top');
		await page.evaluate(() => window.scrollTo(0, 1400));
		await expect(button).toBeVisible();
		await button.click();
		await page.waitForFunction(() => window.scrollY < 2);
		await expect(button).toBeHidden();
	});

	test('roadmap renders tracks with accessible tabs and disclosures', async ({ page }) => {
		await ready(page);
		await expect(page.locator('#roadmap .section-title')).toHaveText('Roadmap');
		await expect(page.locator('.roadmap-tab')).toHaveCount(3);
		await expect(page.locator('.roadmap-tab .tab-title')).toHaveText(['Backend', 'Web app', 'Mobile']);
		await expect(page.locator('.roadmap-tab .tab-sub')).toHaveText(['Core API', 'PWA', 'Native app']);
		await expect(page.locator('#roadmap-tab-backend')).toHaveAttribute('aria-selected', 'true');
		await expect(page.locator('#roadmap-panel-backend')).toBeVisible();
		await expect(page.locator('#roadmap-panel-web')).toBeHidden();
		await expect(page.locator('#roadmap-panel-mobile')).toBeHidden();
		await expect(page.locator('.roadmap-statuskey')).toContainText('Completed');
		await expect(page.locator('.roadmap-statuskey')).toContainText('In progress');
		await expect(page.locator('.roadmap-statuskey')).toContainText('Future');

		await expect(page.locator('#roadmap-panel-backend .phase').first()).toBeVisible();
		await expect(page.locator('#roadmap-panel-backend .roadmap-metric')).toContainText(
			/\d+\/\d+/
		);
		await expect(page.locator('#roadmap-panel-backend .roadmap-foot a')).toHaveAttribute(
			'href',
			'https://github.com/MinePanelProject/minepanel-backend/blob/master/roadmap.json'
		);

		const firstPhase = page.locator('#roadmap-panel-backend .phase').first();
		if ((await firstPhase.getAttribute('open')) === null) {
			await firstPhase.locator('summary').click();
			await expect(firstPhase).toHaveAttribute('open', '');
		}

		await page.click('#roadmap-tab-web');
		await expect(page.locator('#roadmap-panel-web')).toBeVisible();
		await expect(page.locator('#roadmap-panel-backend')).toBeHidden();
		await expect(page.locator('#roadmap-tab-web')).toHaveAttribute('aria-selected', 'true');
		await expect(page.locator('#roadmap-panel-web .phase').first()).toBeVisible();
		await expect(page.locator('#roadmap-panel-web .roadmap-metric')).toContainText(/\d+\/\d+/);
		await expect(page.locator('#roadmap-panel-web .roadmap-foot a')).toHaveAttribute(
			'href',
			'https://github.com/MinePanelProject/minepanel-pwa/blob/master/roadmap.json'
		);

		await page.focus('#roadmap-tab-web');
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('#roadmap-tab-mobile')).toHaveAttribute('aria-selected', 'true');
		await expect(page.locator('#roadmap-panel-mobile')).toBeVisible();
		if ((await page.locator('#roadmap-panel-mobile .phase').count()) === 0) {
			await expect(page.locator('#roadmap-panel-mobile')).toContainText('Mobile app · Planned');
		}
		await page.keyboard.press('Home');
		await expect(page.locator('#roadmap-tab-backend')).toHaveAttribute('aria-selected', 'true');
		await expect(page.locator('#roadmap-panel-backend')).toBeVisible();
	});

	test('privacy route has dedicated metadata and notice content', async ({ page }) => {
		await ready(page, '/privacy');
		await expect(page).toHaveTitle('Privacy Notice - MinePanel');
		await expect(page.locator('h1')).toHaveText('Privacy Notice');
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://minepanel.xyz/privacy');
		await expect(page.locator('.legal-page')).toContainText('does not set analytics cookies');
		await expect(page.locator('.legal-page')).toContainText('minepanel_locale');
		await expect(page.locator('.legal-page')).toContainText('localStorage');
		await expect(page.locator('.legal-page')).toContainText('avatars.githubusercontent.com');
		await expect(page.locator('.legal-page')).toContainText('not used by MinePanel as analytics');
		await expect(page.locator('.legal-page')).toContainText('Cloudflare Pages/Workers');
		await expect(page.locator('.legal-page')).toContainText('hosted MinePanel web app');
		await expect(page.locator('.legal-page')).toContainText('Last updated:');
	});

	test('public SEO endpoints and homepage metadata remain canonical', async ({ page, request }) => {
		await ready(page);
		await expect(page).toHaveTitle(SITE_CONTENT.metadata.title);
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://minepanel.xyz/');
		await expect(page.locator('meta[name="description"]')).toHaveAttribute(
			'content',
			SITE_CONTENT.metadata.seoDescription
		);
		await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
			'content',
			'https://minepanel.xyz/og.png'
		);

		const structuredData = JSON.parse(
			(await page.locator('script[type="application/ld+json"]').textContent()) ?? ''
		);
		expect(structuredData['@context']).toBe('https://schema.org');
		expect(structuredData['@graph']).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					'@id': 'https://minepanel.xyz/#website',
					'@type': 'WebSite',
					url: 'https://minepanel.xyz/',
					inLanguage: 'en'
				}),
				expect.objectContaining({
					'@id': 'https://minepanel.xyz/#software',
					'@type': 'SoftwareApplication',
					url: 'https://minepanel.xyz/',
					inLanguage: 'en'
				})
			])
		);

		const robots = await request.get(`${CAND}/robots.txt`);
		expect(robots.ok()).toBe(true);
		const robotsBody = await robots.text();
		expect(robotsBody).toContain('User-agent: *');
		expect(robotsBody).toContain('Allow: /');
		expect(robotsBody).toContain('Sitemap: https://minepanel.xyz/sitemap.xml');

		const sitemap = await request.get(`${CAND}/sitemap.xml`);
		expect(sitemap.ok()).toBe(true);
		expect(sitemap.headers()['content-type']).toContain('application/xml');
		const sitemapBody = await sitemap.text();
		const sitemapDocument = await page.evaluate((xml) => {
			const document = new DOMParser().parseFromString(xml, 'application/xml');
			const xhtml = 'http://www.w3.org/1999/xhtml';
			return {
				root: document.documentElement.localName,
				parseError: document.querySelector('parsererror')?.textContent ?? '',
				urls: [...document.querySelectorAll('url')].map((url) => ({
					loc: url.querySelector('loc')?.textContent ?? '',
					alternates: [...url.getElementsByTagNameNS(xhtml, 'link')].map((link) => ({
						hreflang: link.getAttribute('hreflang'),
						href: link.getAttribute('href')
					}))
				}))
			};
		}, sitemapBody);
		const expectedLocales = [
			...LOCALE_CODES.map((code) =>
				code === 'en' ? 'https://minepanel.xyz/' : `https://minepanel.xyz/${code}`
			),
			...LOCALE_CODES.map((code) =>
				code === 'en' ? 'https://minepanel.xyz/privacy' : `https://minepanel.xyz/${code}/privacy`
			)
		];
		expect(sitemapDocument.root).toBe('urlset');
		expect(sitemapDocument.parseError).toBe('');
		expect(sitemapDocument.urls.map((url) => url.loc)).toEqual(expectedLocales);
		expect(new Set(sitemapDocument.urls.map((url) => url.loc)).size).toBe(expectedLocales.length);
		for (const url of sitemapDocument.urls) {
			expect(url.alternates.map((alternate) => alternate.hreflang), url.loc).toEqual([
				...LOCALE_CODES,
				'x-default'
			]);
			const isPrivacy = url.loc.endsWith('/privacy');
			expect(
				url.alternates.find((alternate) => alternate.hreflang === 'x-default')?.href,
				url.loc
			).toBe(isPrivacy ? 'https://minepanel.xyz/privacy' : 'https://minepanel.xyz/');
		}
		expect(sitemapBody).not.toContain('app.minepanel.xyz');
		expect(sitemapBody).not.toContain('github.com');
	});

	test('llms.txt identifies authoritative project resources and positioning', async ({ request }) => {
		const llms = await request.get(`${CAND}/llms.txt`);
		expect(llms.ok()).toBe(true);
		const body = await llms.text();
		expect(body).toContain('# MinePanel');
		expect(body).toContain('open-source');
		expect(body).toContain('self-hosted');
		expect(body).toContain('for admins and players');
		expect(body).toContain('https://github.com/MinePanelProject/minepanel-backend');
		expect(body).toContain('https://github.com/MinePanelProject/minepanel-pwa');
		expect(body).toContain('https://github.com/MinePanelProject/minepanel-site');
		expect(body).toContain(
			'https://github.com/MinePanelProject/minepanel-backend/blob/master/docs/deployment.md'
		);
		expect(body).toContain('https://github.com/MinePanelProject/minepanel-backend/blob/master/roadmap.json');
		expect(body).toContain('https://github.com/MinePanelProject/minepanel-pwa/blob/master/roadmap.json');
		expect(body).not.toMatch(/coming soon|planned feature|will support/i);
	});

	test('mobile navigation opens, closes, and retains valid links', async ({ page }) => {
		await ready(page);
		await page.setViewportSize({ width: 375, height: 812 });
		const nav = page.locator('.site-nav');
		const toggle = page.locator('.nav-toggle');
		const panel = page.locator('.nav-panel');
		const main = page.locator('#main-content');
		await expect(toggle).toBeVisible();
		await expect(page.locator('.nav-lang-mobile .language-trigger')).toBeVisible();
		await expect(page.locator('.nav-lang-desktop')).toBeHidden();
		await expect(toggle).toHaveText('');
		await expect(toggle).toHaveAttribute('aria-label', 'Open navigation');
		await expect(panel).toBeHidden();
		await toggle.click();
		await expect(panel).toBeVisible();
		await expect(page.locator('.nav-item[data-kind="home"]')).toBeVisible();
		await expect(nav).toHaveAttribute('data-state', 'open');
		await expect(toggle).toHaveAttribute('aria-expanded', 'true');
		await expect(toggle).toHaveAttribute('aria-label', 'Close navigation');
		await expect(main).toHaveAttribute('inert', '');
		await page.click('.nav-panel .nav-item[href="#roles"]');
		await expect(panel).toBeHidden();
		await expect(nav).toHaveAttribute('data-state', 'closed');
		expect(await main.getAttribute('inert')).toBeNull();
		await toggle.click();
		await expect(panel).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(panel).toBeHidden();
		expect(await page.evaluate(() => document.activeElement?.classList.contains('nav-toggle'))).toBe(true);
	});

	test('team avatars stay GitHub-hosted or same-origin and local fonts resolve', async ({ page }) => {
		const thirdParty: string[] = [];
		const fonts: string[] = [];
		page.on('request', (request) => {
			const url = request.url();
			if (!url.startsWith(CAND) && !url.startsWith('data:')) thirdParty.push(url);
			if (url.endsWith('.woff2')) fonts.push(url);
		});
		await ready(page);
		await expect(page.locator('.team-avatar')).toHaveCount(2);
		const allowedThirdPartyPrefixes = [
			'https://avatars.githubusercontent.com/',
			'https://umami.okazakee.dev/'
		];
		expect(thirdParty.length).toBeGreaterThanOrEqual(2);
		expect(thirdParty.every((url) => allowedThirdPartyPrefixes.some((prefix) => url.startsWith(prefix)))).toBe(true);
		expect(thirdParty.some((url) => url.startsWith('https://avatars.githubusercontent.com/'))).toBe(true);
		expect(thirdParty.some((url) => url.startsWith('https://umami.okazakee.dev/'))).toBe(true);
		expect(fonts.some((url) => url.includes('/fonts/press-start-2p-latin.woff2'))).toBe(true);
		expect(fonts.some((url) => url.includes('/fonts/vt323-latin.woff2'))).toBe(true);
		const css = await page.evaluate(() =>
			[...document.styleSheets]
				.flatMap((sheet) => {
					try {
						return [...sheet.cssRules].map((rule) => rule.cssText);
					} catch {
						return [];
					}
				})
				.join('\n')
		);
		expect(css).not.toContain('fonts.googleapis.com');
		expect(css).not.toContain('fonts.gstatic.com');
	});

	test('content remains available with JavaScript disabled', async ({ browser }) => {
		const context = await browser.newContext({ javaScriptEnabled: false });
		const page = await context.newPage();
		await stubRemoteAssets(page);
		await page.goto(CAND, { waitUntil: 'networkidle' });
		await expect(page.locator('h1')).toHaveText('MinePanel');
		await expect(page.locator('.core-feature')).toHaveCount(6);
		await expect(page.locator('.role-card')).toHaveCount(2);
		await expect(page.locator('.team-member')).toHaveCount(2);
		await expect(page.locator('.roadmap-tab')).toHaveCount(3);
		expect(await page.locator('#roadmap-panel-backend .phase').count()).toBeGreaterThan(0);
		await context.close();
	});
});

test.describe('localization', () => {
	function messageShape(value: unknown, prefix = ''): string[] {
		if (Array.isArray(value)) {
			return value.flatMap((item, index) => messageShape(item, `${prefix}[${index}]`));
		}
		if (value && typeof value === 'object') {
			return Object.entries(value).flatMap(([key, child]) =>
				messageShape(child, prefix ? `${prefix}.${key}` : key)
			);
		}
		return [prefix];
	}

	test('all 20 locales share the English message shape and placeholders', () => {
		expect(LOCALE_CODES).toHaveLength(20);
		const expectedShape = messageShape(getMessages('en'));
		for (const locale of LOCALE_CODES) {
			const messages = getMessages(locale);
			expect(messageShape(messages), locale).toEqual(expectedShape);
			expect(messages.roadmap.percentComplete, locale).toContain('{progress}');
			expect(messages.roadmap.phaseCount, locale).toContain('{count}');
			expect(messages.roadmap.phaseCountPlural, locale).toContain('{count}');
			expect(messages.roadmap.snapshotWithDate, locale).toContain('{date}');
			const json = JSON.stringify(messages);
			expect(json, `${locale} contains an em dash`).not.toContain('\u2014');
			expect(json, `${locale} contains an unresolved placeholder`).not.toContain('@@PH');
		}
		expect(LOCALE_INFO.ar.dir).toBe('rtl');
		expect(LOCALE_INFO.fa.dir).toBe('rtl');
		expect(LOCALE_INFO.ur.dir).toBe('rtl');
	});

	test('navbar labels and team roles stay in English across locales', () => {
		for (const locale of LOCALE_CODES) {
			const content = getSiteContent(locale);
			expect(content.nav).toEqual(getSiteContent('en').nav);
			expect(content.nav.features).toBe('Features');
			expect(content.nav.roles).toBe('Admins & Players');
			expect(content.nav.selectLanguage).toBe('Select language');
			expect(content.team.members.map((member) => member.role)).toEqual([
				'Founder / Full-stack',
				'AI Engineer'
			]);
		}
		const italian = getMessages('it');
		expect(italian.hero.copy).toContain(
			'Gestisci i server che amministri e accedi a quelli su cui giochi.'
		);
		expect(italian.hero.copy).not.toContain('che gestisci');
		expect(italian.roles.cards.admin.headline).toBe('Gestisci i tuoi server.');
	});

	test('server resolves locale from browser language, cookie, and RTL', async ({ request }) => {
		const spanish = await request.get(`${CAND}/`, {
			headers: { 'accept-language': 'es-MX,es;q=0.9,en;q=0.5' }
		});
		expect(spanish.ok()).toBe(true);
		expect(spanish.headers()['content-language']).toBe('es');
		expect(spanish.headers()['vary']).toContain('Accept-Language');
		const esHtml = await spanish.text();
		const es = getMessages('es');
		expect(esHtml).toContain('<html lang="es" dir="ltr"');
		expect(esHtml).toContain(es.hero.heading);
		expect(esHtml).toContain(es.metadata.title);
		expect(esHtml).toContain('<link rel="canonical" href="https://minepanel.xyz/es"');

		const arabic = await request.get(`${CAND}/`, {
			headers: { 'accept-language': 'ar-EG,ar;q=0.9' }
		});
		const ar = getMessages('ar');
		const arHtml = await arabic.text();
		expect(arHtml).toContain('<html lang="ar" dir="rtl"');
		expect(arHtml).toContain(ar.hero.heading);

		const cookieWins = await request.get(`${CAND}/`, {
			headers: { 'accept-language': 'es-MX', cookie: 'minepanel_locale=ja' }
		});
		const ja = getMessages('ja');
		const jaHtml = await cookieWins.text();
		expect(jaHtml).toContain('<html lang="ja" dir="ltr"');
		expect(jaHtml).toContain(ja.hero.heading);

		const fallback = await request.get(`${CAND}/`, {
			headers: { 'accept-language': 'xx-YY' }
		});
		expect(await fallback.text()).toContain('<html lang="en" dir="ltr"');

		const privacy = await request.get(`${CAND}/privacy`, {
			headers: { 'accept-language': 'de-DE,de;q=0.9' }
		});
		const de = getMessages('de');
		const deHtml = await privacy.text();
		expect(deHtml).toContain('<html lang="de" dir="ltr"');
		expect(deHtml).toContain(de.privacy.title);
		expect(deHtml).toContain('<link rel="canonical" href="https://minepanel.xyz/de/privacy"');
	});

	test('localized routes expose canonical URLs, hreflang alternates, and localized links', async ({
		page,
		request
	}) => {
		await ready(page, '/it');
		await expect(page.locator('html')).toHaveAttribute('lang', 'it');
		await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			'href',
			'https://minepanel.xyz/it'
		);
		await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'it_IT');
		const alternates = await page.locator('link[rel="alternate"][hreflang]').evaluateAll((links) =>
			links.map((link) => ({
				hreflang: link.getAttribute('hreflang'),
				href: link.getAttribute('href')
			}))
		);
		expect(alternates).toHaveLength(LOCALE_CODES.length + 1);
		expect(alternates).toContainEqual({
			hreflang: 'en',
			href: 'https://minepanel.xyz/'
		});
		expect(alternates).toContainEqual({
			hreflang: 'it',
			href: 'https://minepanel.xyz/it'
		});
		expect(alternates).toContainEqual({
			hreflang: 'x-default',
			href: 'https://minepanel.xyz/'
		});
		await expect(page.locator('.site-footer a[href="/it/privacy"]')).toBeVisible();

		await ready(page, '/it/privacy');
		await expect(page.locator('html')).toHaveAttribute('lang', 'it');
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			'href',
			'https://minepanel.xyz/it/privacy'
		);
		await expect(page.locator('.legal-back')).toHaveAttribute('href', '/it');
		const privacyAlternates = await page
			.locator('link[rel="alternate"][hreflang]')
			.evaluateAll((links) =>
				links.map((link) => ({
					hreflang: link.getAttribute('hreflang'),
					href: link.getAttribute('href')
				}))
			);
		expect(privacyAlternates).toContainEqual({
			hreflang: 'en',
			href: 'https://minepanel.xyz/privacy'
		});
		expect(privacyAlternates).toContainEqual({
			hreflang: 'x-default',
			href: 'https://minepanel.xyz/privacy'
		});

		const defaultPrefix = await request.get(`${CAND}/en`, { maxRedirects: 0 });
		expect(defaultPrefix.status()).toBe(308);
		expect(defaultPrefix.headers()['location']).toBe('/');
		const invalidLocale = await request.get(`${CAND}/xx`);
		expect(invalidLocale.status()).toBe(404);
	});

	test('language switch lists all locales and persists the choice', async ({ page }) => {
		await ready(page);
		const desktopSwitch = page.locator('.nav-lang-desktop .language-switch');
		await expect(desktopSwitch.locator('.language-trigger')).toBeVisible();
		await desktopSwitch.locator('.language-trigger').click();
		await expect(desktopSwitch.locator('.language-option')).toHaveCount(20);
		await expect(desktopSwitch.locator('.language-group')).toHaveCount(LANGUAGE_GROUPS.length);
		await expect(desktopSwitch.locator('.language-group-label')).toHaveText(['Europe', 'Asia']);
		const orderedCodes = await desktopSwitch
			.locator('.language-option')
			.evaluateAll((options) => options.map((option) => option.getAttribute('data-locale')));
		expect(orderedCodes).toEqual(LANGUAGE_GROUPS.flatMap((group) => [...group.codes]));
		const optionsFit = await desktopSwitch.locator('.language-option').evaluateAll((options) =>
			options.every((option) => option.scrollWidth <= option.clientWidth + 1)
		);
		expect(optionsFit).toBe(true);
		await expect(desktopSwitch.locator('.language-option[aria-current="true"]')).toContainText(
			'English'
		);
		await page.locator('.nav-lang-desktop .language-option[data-locale="fr"]').click();
		await page.waitForFunction(() => document.documentElement.lang === 'fr');
		await page.waitForLoadState('networkidle');
		await expect(page).toHaveURL(`${CAND}/fr`);
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			'href',
			'https://minepanel.xyz/fr'
		);
		const fr = getMessages('fr');
		await expect(page.locator('.hero-heading')).toContainText(fr.hero.heading);
		await expect(page.locator('.nav-lang-desktop .language-trigger')).toContainText('FR');
		expect(await page.evaluate(() => localStorage.getItem('minepanel_locale'))).toBe('fr');
		expect(await page.evaluate(() => document.cookie)).toContain('minepanel_locale=fr');
		expect(await page.evaluate(() => window.minepanelSetLocale('xx'))).toBe(false);
	});

	test('navigation fits without overlapping controls in every locale', async ({ browser }) => {
		test.setTimeout(120000);
		for (const code of LOCALE_CODES) {
			for (const width of [1280, 390]) {
				const context = await browser.newContext({
					viewport: { width, height: 900 },
					extraHTTPHeaders: { 'Accept-Language': code }
				});
				const page = await context.newPage();
				await page.route('https://avatars.githubusercontent.com/**', (route) =>
					route.fulfill({ status: 200, contentType: 'image/png', body: AVATAR_PNG })
				);
				await page.route('https://umami.okazakee.dev/**', (route) =>
					route.fulfill({ status: 200, body: '' })
				);
				await page.goto(`${CAND}/`, { waitUntil: 'domcontentloaded' });
				await page.waitForSelector('.site-nav');
				const result = await page.evaluate(() => {
					const visible = (element: Element) => {
						const style = getComputedStyle(element);
						const rect = element.getBoundingClientRect();
						return (
							style.display !== 'none' &&
							style.visibility !== 'hidden' &&
							rect.width > 0 &&
							rect.height > 0
						);
					};
					const selectors = [
						'.nav-home .brand',
						'.nav-lang-desktop .language-trigger',
						'.nav-lang-mobile .language-trigger',
						'.nav-toggle',
						'.nav-sections .nav-item',
						'.nav-resource .nav-item'
					];
					const rects = selectors
						.flatMap((selector) => [...document.querySelectorAll(selector)])
						.filter(visible)
						.map((element) => {
							const rect = element.getBoundingClientRect();
							return {
								label: element.textContent?.trim().slice(0, 24) ?? '',
								left: rect.left,
								right: rect.right,
								top: rect.top,
								bottom: rect.bottom
							};
						})
						.sort((a, b) => a.left - b.left);
					const overlaps: string[] = [];
					for (let first = 0; first < rects.length; first += 1) {
						for (let second = first + 1; second < rects.length; second += 1) {
							const a = rects[first];
							const b = rects[second];
							if (
								a.right > b.left + 0.5 &&
								a.left < b.right - 0.5 &&
								a.bottom > b.top + 0.5 &&
								a.top < b.bottom - 0.5
							) {
								overlaps.push(`${a.label} overlaps ${b.label}`);
							}
						}
					}
					const inner = document.querySelector('.nav-inner');
					if (!inner) return { overlaps: ['missing nav'], outside: true, overflow: true };
					const navRect = inner.getBoundingClientRect();
					const outside = rects
						.filter((rect) => rect.left < navRect.left - 0.5 || rect.right > navRect.right + 0.5)
						.map((rect) => rect.label);
					const overflow = inner.scrollWidth > inner.clientWidth + 1;
					return { overlaps, outside, overflow };
				});
				expect(result, `${code} at ${width}px`).toEqual({
					overlaps: [],
					outside: [],
					overflow: false
				});
				await context.close();
			}
		}
	});

	test('roadmap translations cache by source hash and refresh on source diffs', async () => {
		const source = {
			updatedAt: '2026-05-01',
			phases: [
				{
					id: '1',
					label: 'Phase 1',
					name: 'Bootstrap',
					status: 'done',
					description: 'First phase',
					items: [{ text: 'Set up', done: true }],
					progress: 100,
					progressLabel: null
				}
			]
		};
		let aiCalls = 0;
		const cacheEntries = new Map<string, string>();
		const runtime: RoadmapTranslationRuntime = {
			env: {
				AI: {
					async run() {
						aiCalls += 1;
						return {
							response: JSON.stringify({
								phases: [
									{
										label: 'Fase 1',
										name: 'Arranque',
										description: 'Primera fase',
										progressLabel: null,
										items: ['Configurar']
									}
								]
							})
						};
					}
				}
			},
			caches: {
				default: {
					async match(key) {
						const value = cacheEntries.get(String(key));
						return value === undefined ? undefined : new Response(value);
					},
					async put(key, response) {
						cacheEntries.set(String(key), await response.text());
					}
				}
			}
		};
		const first = await translateRoadmapEnvelope('backend', source, 'es', runtime);
		expect(aiCalls).toBe(1);
		expect(JSON.stringify(first)).toContain('Arranque');
		const second = await translateRoadmapEnvelope('backend', source, 'es', runtime);
		expect(aiCalls).toBe(1);
		expect(JSON.stringify(second)).toBe(JSON.stringify(first));
		expect(cacheEntries.size).toBe(1);

		const changed = {
			...source,
			phases: [{ ...source.phases[0], name: 'Bootstrap updated' }]
		};
		const third = await translateRoadmapEnvelope('backend', changed, 'es', runtime);
		expect(aiCalls).toBe(2);
		expect(cacheEntries.size).toBe(2);
		expect(JSON.stringify(third)).toContain('Primera fase');
		expect(JSON.stringify(source)).toContain('Bootstrap');

		const noAi = await translateRoadmapEnvelope('backend', changed, 'es', {});
		expect(JSON.stringify(noAi)).toContain('Bootstrap updated');
		const badAi: RoadmapTranslationRuntime = {
			env: { AI: { async run() { return { response: 'not json' }; } } },
			caches: { default: { async match() { return undefined; }, async put() {} } }
		};
		const fallback = await translateRoadmapEnvelope('backend', changed, 'es', badAi);
		expect(JSON.stringify(fallback)).toContain('Bootstrap updated');
	});
});

test.describe('data layer: ownership and roadmap fixtures', () => {
	test('roadmap endpoints use independently owned roadmap files', () => {
		expect(BACKEND_ROADMAP_URL).toMatch(/minepanel-backend\/refs\/heads\/master\/roadmap\.json$/);
		expect(WEB_APP_ROADMAP_URL).toMatch(/minepanel-pwa\/refs\/heads\/master\/roadmap\.json$/);
		expect(MOBILE_ROADMAP_URL).toMatch(/minepanel-mobile\/refs\/heads\/master\/roadmap\.json$/);
	});

	test('site presentation is local and remote roadmap data cannot replace it', () => {
		expect(SITE_CONTENT.features.items).toHaveLength(6);
		expect(SITE_CONTENT.roles.cards).toHaveLength(2);
		expect(SITE_CONTENT.team.members).toHaveLength(2);
		expect(SITE_CONTENT.team.members.map((member) => member.name)).toEqual(['Cristian', 'Aether']);
		expect(SITE_CONTENT.team.members.map((member) => member.avatarSrc)).toEqual([
			'https://avatars.githubusercontent.com/u/17621558?v=4&size=128',
			'/aether-logo.png'
		]);
		expect(SITE_CONTENT.team.members.map((member) => member.github)).toEqual([
			'https://github.com/okazakee',
			'https://github.com/Aether-V'
		]);

		const data = buildSiteData({
			backend: {
				meta: { title: 'remote content must not be used' },
				features: [],
				techStack: [],
				team: [],
				phases: []
			},
			web: null,
			mobile: null
		});
		expect(data.content).toBe(SITE_CONTENT);
		expect(data.content.metadata.title).toBe(
			'MinePanel: Self-Hosted Minecraft Server Management for Admins and Players'
		);
		const backend = data.tracks.find((track) => track.key === 'backend');
		expect(backend?.phases).toBeNull();
		expect(backend?.stateText).toBe('UNAVAILABLE');
		expect(data.tracks.find((track) => track.key === 'web')?.stateText).toBe('UNAVAILABLE');
		expect(data.tracks.find((track) => track.key === 'mobile')?.stateText).toBe('PLANNED');
	});

	test('published roadmap envelope is parsed with phases and updatedAt', () => {
		const track = parseTrackEnvelope({
			updatedAt: '2026-05-01',
			phases: [
				{
					id: '1',
					label: 'Phase 1',
					name: 'Web Dashboard',
					status: 'wip',
					description: 'Milestone',
					items: [{ text: 'item', done: false }],
					progress: 50,
					progressLabel: '50%'
				}
			]
		});
		expect(track.phases).toHaveLength(1);
		expect(track.updatedAt).toBe('2026-05-01');
		expect(track.phases?.[0].status).toBe('wip');
		expect(track.phases?.[0].badge).toBe('IN PROGRESS');
		expect(track.phases?.[0].collapsed).toBe(false);
		const built = buildTrack('web', track.phases, track.updatedAt);
		expect(built.sourceNote).toBe('Repository snapshot · 2026-05-01');
		expect(built.stateText).toBe('1 PHASE');
		expect(built.panelTitle).toBe(SITE_CONTENT.roadmap.tracks.web.panelTitle);
	});

	test('semantic phase IDs remain unchanged during normalization', () => {
		const ids = ['1', 'next', '1.5', '2a', 'backend-2'];
		const phases = parsePhases(
			ids.map((id) => ({
				id,
				label: id,
				name: 'Phase',
				description: 'Milestone'
			}))
		);

		expect(phases.map((phase) => phase.id)).toEqual(ids);
	});

	test('phase disclosure defaults only open active work', () => {
		const phases = parsePhases([
			{ id: '1', label: 'Phase 1', name: 'Done', status: 'completed', description: 'x' },
			{ id: '2', label: 'Phase 2', name: 'Active', status: 'wip', description: 'x' },
			{ id: '3', label: 'Phase 3', name: 'Later', status: 'future', description: 'x' }
		]);
		expect(phases.map((phase) => phase.collapsed)).toEqual([true, false, true]);
		expect(phases.map((phase) => phase.badge)).toEqual(['DONE', 'IN PROGRESS', 'FUTURE']);
	});

	test('one unavailable roadmap source degrades independently', () => {
		const data = buildSiteData({
			backend: null,
			web: {
				updatedAt: '2026-05-01',
				phases: [
					{
						id: '1',
						label: 'Phase 1',
						name: 'Dashboard',
						status: 'done',
						description: 'Published',
						items: []
					}
				]
			},
			mobile: null
		});
		const backend = data.tracks.find((track) => track.key === 'backend');
		const web = data.tracks.find((track) => track.key === 'web');
		const mobile = data.tracks.find((track) => track.key === 'mobile');
		expect(backend?.phases).toBeNull();
		expect(backend?.sourceNote).toBe('');
		expect(web?.phases).toHaveLength(1);
		expect(web?.sourceNote).toBe('Repository snapshot · 2026-05-01');
		expect(mobile?.phases).toBeNull();
		expect(mobile?.stateText).toBe('PLANNED');
	});

	test('status normalization and progress clamping', () => {
		expect(normalizeStatus('completed')).toBe('done');
		expect(normalizeStatus('done')).toBe('done');
		expect(normalizeStatus('wip')).toBe('wip');
		expect(normalizeStatus('future')).toBe('future');
		expect(normalizeStatus('unknown')).toBe('planned');
		expect(clampProgress(150)).toBe(100);
		expect(clampProgress(-5)).toBe(0);
		expect(clampProgress(42)).toBe(42);
		expect(clampProgress('nope')).toBeNull();
	});

	test('hostile remote roadmap content stays data in the normalized view model', () => {
		const phases = parsePhases([
			{
				id: '1',
				label: '<b>x</b>',
				name: 'phase',
				status: 'planned',
				description: '& < > "',
				items: [{ text: '<svg onload=alert(1)>', done: false }]
			}
		]);
		expect(phases[0].label).toBe('<b>x</b>');
		expect(phases[0].items[0].text).toBe('<svg onload=alert(1)>');
	});
});
