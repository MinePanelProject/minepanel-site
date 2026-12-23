# Deployment

This document describes how the SvelteKit codebase is deployed to **Cloudflare Pages** at
[`minepanel.xyz`](https://minepanel.xyz).

## Current architecture

`adapter-cloudflare` emits static assets plus a Pages Worker. The root layout keeps SSR enabled,
CSR disabled, and prerendering enabled by default. The homepage opts out with
`src/routes/+page.server.ts` (`prerender = false`) because it combines local typed presentation
content with validated roadmap JSON fetched at request time and sends `no-cache, must-revalidate`,
so a fresh deployment is visible immediately. The `/privacy` route uses the default prerender behavior.

Static presentation content lives in `src/lib/data/site-content.ts` (hero, core features, admin/player
roles, self-hosted architecture, roadmap labels, team, footer). Changes to that content require a
site deployment. The homepage loader fetches only roadmap sources from GitHub in the Cloudflare
runtime. Failures are isolated and fall back to truthful empty/unavailable roadmap states. These
requests are server-side; the browser does not call GitHub APIs. Normal page loads use same-origin
JavaScript, CSS, local assets, and locally hosted fonts, plus two intentional remote exceptions: the
GitHub-hosted team avatar images (other team avatars are local assets under `static/`), and the
anonymous, cookieless analytics scripts served by the self-hosted Umami
instance at `umami.okazakee.dev` (see `/privacy`).

## Cloudflare Pages settings

- Git root directory: `` (repository root)
- Framework preset: `SvelteKit`
- Build command: `bun run build`
- Output directory: `.svelte-kit/cloudflare`
- Node build version: `22.12.x`
- Production branch: `main`
- Runtime compatibility flag: `nodejs_als` in `wrangler.jsonc`

`wrangler.jsonc` contains no account IDs or secrets.

## Deploy flow

Pushes to `main` trigger a Cloudflare Pages build through the GitHub integration. Preview
deployments are created for pull requests; rollbacks are available in the Cloudflare dashboard.

## Content sources

The website owns its presentation content locally in typed TypeScript. Factual implementation
progress remains remote and is independently owned by each implementation repository:

- `roadmap.json` from `minepanel-backend` (Backend tab)
- `roadmap.json` from `minepanel-pwa` (Web app tab)
- the mobile `roadmap.json` when published (Mobile tab; otherwise shown as planned)

Each `roadmap.json` is the published machine-readable projection of that repository's `ROADMAP.md`,
which carries the rationale, dependencies and gates behind the progress items. Roadmap updates do not
require a minepanel-site deployment. Static website copy changes do require one. Rendered homepage
responses are never served stale (`no-cache, must-revalidate`); only the roadmap `fetch()`
subrequests are cached at the Cloudflare subrequest layer via `cf.cacheEverything` and
`cacheTtlByStatus` (2xx 10 minutes, 404 60 s, 5xx never cached).

Canonical engineering documents (not consumed by the site, but the sources for any future public
documentation) live in each implementation repository as `SPEC.md`, `ARCHITECTURE.md`, `ROADMAP.md`
and `DEVELOPMENT.md`.

## Verification

- `https://minepanel.xyz/` renders the SvelteKit homepage.
- `https://minepanel.xyz/privacy` renders the prerendered Privacy Notice.
- `https://minepanel.xyz/robots.txt` permits normal indexing and points crawlers to the sitemap.
- `https://minepanel.xyz/sitemap.xml` lists the public canonical pages.
- `https://minepanel.xyz/llms.txt` provides a curated project and repository reference for AI systems.

- `bun run check` validates the Svelte and TypeScript source.
- `bun run build` produces `.svelte-kit/cloudflare`.
- `bun run parity` runs the Playwright behavior, accessibility, responsive, asset, and data-layer suite.

The homepage advertises `/llms.txt` with the standard `describedby` link relation as an additive, consumer-dependent discovery hint; it is not required for search indexing.

The homepage does not claim zero platform-level data collection. Cloudflare may process request and
security logs, and GitHub may process the runtime's public-content requests. See `/privacy` for the
scope and limits of the site's data processing.
