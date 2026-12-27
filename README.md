# MinePanel Site

SvelteKit site for [minepanel.xyz](https://minepanel.xyz), the public site for MinePanel: a self-hosted Minecraft server management panel for admins and players.

The site uses TypeScript, SvelteKit, and [`@sveltejs/adapter-cloudflare`](https://svelte.dev/docs/kit/adapter-cloudflare). It is served by Cloudflare Pages with a Pages Worker for the runtime landing route. The homepage is intentionally not fully prerendered: its server loader fetches and validates current roadmap data, revalidating on every request (`no-cache, must-revalidate`) so new deployments are immediately visible. Only the remote roadmap fetches are cached, at the Cloudflare subrequest layer. The `/privacy` route is rendered at runtime as well so it can follow the request locale; the sitemap and static assets remain generated/static.

## Requirements

- [Bun](https://bun.sh) for installing and running scripts
- Node 22.12.x (see `.node-version` and `package.json#engines`)

## Commands

```bash
bun install            # install dependencies
bun run dev            # Vite dev server with HMR
bun run check          # svelte-check type checks
bun run build          # build the Cloudflare Pages output
bun run pages:preview  # serve the build locally (scripts/pages-preview.mjs, wrangler pages dev)
bun run parity         # Playwright behavior/accessibility suite (committed roadmap fixtures + wrangler preview)
bun run check:upstream # live HTTP 200 + envelope check of the three upstream roadmap URLs (scheduled)
bun run check:docs     # documentation link/path/script integrity check
bun run test:scripts   # node --test suites for the local gate scripts
bun run hooks:install  # install the shared local pre-push hook (once per clone)
bun run hooks:check    # verify the installed local pre-push hook
```

## Structure

```
src/
  hooks.server.ts      # locale resolution, html lang/dir, Content-Language, Vary
  routes/
    +layout.ts         # shared SSR/prerender/CSR flags
    +layout.server.ts  # request locale for layouts and pages
    +layout.svelte     # metadata, canonical URLs, and global styles
    [[locale=locale]]/  # optional localized route prefix; omitted for English
      +page.server.ts   # runtime homepage roadmap loader and revalidation headers
      +page.svelte      # homepage section composition
      privacy/          # runtime-localized Privacy Notice route
    sitemap.xml/       # generated sitemap
  lib/
    components/        # Nav, LanguageSwitch, Hero, Brand, Button, Badge,
                       # SectionHeading, TerrainDivider, Features, Roles, RoleCard,
                       # SelfHost, Team, Footer, roadmap/*
    data/              # local typed site content, roadmap endpoints/validation/loading
    i18n/              # locale registry, detection, and 20 message dictionaries
    styles/            # design tokens + global, primitive, section and roadmap CSS
static/
  fonts/               # locally hosted Press Start 2P and VT323 WOFF2 files
  robots.txt, llms.txt
  favicon.png, og.png, logo-hero.png, icon-512.png, aether-logo.png
  interactions.js      # framework-independent tab and mobile-nav interactions
tests/                 # Playwright behavior and data-layer tests
docs/                  # deployment notes
```

## Content and data loading

Static presentation content is owned by this repository in typed TypeScript at
[`src/lib/data/site-content.ts`](./src/lib/data/site-content.ts). This includes metadata, the hero,
core-feature cards, admin/player role cards, the self-hosted architecture diagram, roadmap
presentation labels, team data, GitHub links, and avatar assets. Static copy changes require a
minepanel-site deployment.

`src/routes/[[locale=locale]]/+page.server.ts` calls `loadSiteData()` at runtime. The loader fetches and validates only
roadmap JSON from each implementation repository:

- [`roadmap.json`](https://github.com/MinePanelProject/minepanel-backend/blob/master/roadmap.json) from `minepanel-backend`
- [`roadmap.json`](https://github.com/MinePanelProject/minepanel-pwa/blob/master/roadmap.json) from `minepanel-pwa`
- the mobile [`roadmap.json`](https://github.com/MinePanelProject/minepanel-mobile/blob/master/roadmap.json) when that repository publishes one

Each `roadmap.json` is the published machine-readable projection of that repository's `ROADMAP.md`
(the companion `SPEC.md`, `ARCHITECTURE.md` and `DEVELOPMENT.md` documents are the canonical
engineering sources and are not consumed by this site).

Each request has an independent timeout and is validated before it reaches the roadmap components.
Missing or invalid sources degrade only their own roadmap track. These are server-side
Cloudflare/runtime requests; the browser does not fetch GitHub APIs or roadmap JSON. Roadmap updates
therefore do not require a minepanel-site deployment. The site has no star counter or client-side
content fetch; the only analytics it uses are anonymous, cookieless, and self-hosted (see *Privacy and
browser dependencies* below).

## Localization

Presentation copy, metadata, roadmap UI labels, and the privacy notice live in
[`src/lib/i18n/messages/`](./src/lib/i18n/messages/) for 20 locales: English, Simplified Chinese,
Hindi, Spanish, Arabic, Bengali, Portuguese, Russian, Japanese, German, French, Indonesian, Turkish,
Korean, Vietnamese, Italian, Polish, Persian, Urdu, and Dutch. Arabic, Persian, and Urdu render RTL.

English pages live at `/` and `/privacy`; every other locale has an explicit path prefix such as
`/it` and `/it/privacy`. `/en` redirects to the unprefixed English URL. On unprefixed URLs,
`src/hooks.server.ts` resolves the request locale from the `minepanel_locale` cookie, then the
`Accept-Language` header (the browser/OS language), falling back to English; an explicit path
locale always wins. It sets the document `lang` and `dir`, `Content-Language`, and
`Vary: Accept-Language, Cookie`. The navbar includes a native-language selector (desktop before
GitHub, mobile before the menu button). Selecting a locale calls
`window.minepanelSetLocale(locale)`, which stores the choice in `localStorage` and the
`minepanel_locale` cookie, then navigates to the localized path. Navbar labels and team roles
intentionally remain in English in every locale.

Every localized page emits a self-canonical URL, `hreflang` alternate links for all 20 locales plus
`x-default`, a localized `og:locale`, and localized JSON-LD `inLanguage`. The prerendered sitemap
lists the 40 canonical homepage and privacy URLs with matching `xhtml:link` alternates.

Roadmap phase content is translated server-side through a content-hash cache: the canonical
`roadmap.json` files remain untouched in their owning repositories for API, AI, and translation
systems. The site computes a SHA-256 key from each track's translatable phase fields and locale,
reuses a matching cached translation from Cloudflare Cache API, and only calls Workers AI on a cache
miss. A changed roadmap produces a new hash, so it is translated and cached independently; failures
or a missing AI binding fall back to the source text. The Workers AI binding is declared as `AI` in
`wrangler.jsonc`; `scripts/pages-preview.mjs` strips that binding only for local previews/tests so
they run without Cloudflare credentials.

## Privacy and browser dependencies

The site has no advertising, profiling, marketing tracking, contact form, or analytics cookies. It stores a first-party preference cookie and `localStorage` entry named `minepanel_locale` to remember the selected language; the analytics script only reads the standard `umami.disabled` opt-out flag. Anonymous, cookieless usage statistics (aggregate page views, click positions, scroll depth) and masked, anonymized session replays are processed by a self-hosted Umami instance; this is the only analytics the site uses, input fields are masked, and sensitive areas are excluded from recording. The project fonts are served from `static/fonts/` under the SIL Open Font License, so normal homepage loads do not request Google Fonts. Team avatars for members with a GitHub profile are dynamically loaded from GitHub's avatar service (`avatars.githubusercontent.com`); the other team avatar is served from this site. The analytics scripts load from `umami.okazakee.dev`. See [`src/routes/[[locale=locale]]/privacy/+page.svelte`](./src/routes/%5B%5Blocale=locale%5D%5D/privacy/+page.svelte) for the full notice.

## Deployment

Hosted on **Cloudflare Pages**, connected to this repository:

- production branch: `main`
- build command: `bun run build`
- output directory: `.svelte-kit/cloudflare`
- Node version: 22.12.x

`svelte.config.js` routes requests through the Cloudflare adapter. The homepage and `/privacy` opt into runtime rendering with `prerender = false`; the homepage sends `no-cache, must-revalidate`, so deployed HTML is never served stale; remote roadmap fetches are cached by Cloudflare at the subrequest layer (2xx 10 minutes, 404 60 s, 5xx never). Static assets and the sitemap remain prerendered. `wrangler.jsonc` contains the `nodejs_als` compatibility flag and no account IDs or secrets. See [`docs/deployment.md`](./docs/deployment.md).

## Related projects

- [`minepanel-backend`](https://github.com/MinePanelProject/minepanel-backend): self-hosted NestJS API, PostgreSQL, Caddy, Docker orchestration, authentication, and server lifecycle; engineering documentation in [`SPEC.md`](https://github.com/MinePanelProject/minepanel-backend/blob/master/SPEC.md), [`ARCHITECTURE.md`](https://github.com/MinePanelProject/minepanel-backend/blob/master/ARCHITECTURE.md), [`ROADMAP.md`](https://github.com/MinePanelProject/minepanel-backend/blob/master/ROADMAP.md)
- [`minepanel-pwa`](https://github.com/MinePanelProject/minepanel-pwa): hosted web app / PWA client for operator-selected self-hosted backends at [app.minepanel.xyz](https://app.minepanel.xyz); engineering documentation in [`SPEC.md`](https://github.com/MinePanelProject/minepanel-pwa/blob/master/SPEC.md), [`ARCHITECTURE.md`](https://github.com/MinePanelProject/minepanel-pwa/blob/master/ARCHITECTURE.md), [`ROADMAP.md`](https://github.com/MinePanelProject/minepanel-pwa/blob/master/ROADMAP.md)
