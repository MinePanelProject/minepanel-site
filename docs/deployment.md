# Deployment

This document describes how the SvelteKit codebase is deployed to **Cloudflare Pages** at
[`minepanel.xyz`](https://minepanel.xyz).

## Current architecture

`adapter-cloudflare` emits static assets plus a Pages Worker. The root layout keeps SSR enabled,
CSR disabled, and prerendering enabled by default. The homepage opts out with
`src/routes/[[locale=locale]]/+page.server.ts` (`prerender = false`) because it combines local typed presentation
content with validated roadmap JSON fetched at request time and sends `no-cache, must-revalidate`,
so a fresh deployment is visible immediately. The `/privacy` route also opts out (`prerender = false`)
so its content can be rendered in the request locale; the sitemap and static assets remain
prerendered/static.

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

- Cloudflare Pages project: `minepanel` (matches `name` in `wrangler.jsonc`)
- Git root directory: `` (repository root)
- Framework preset: `SvelteKit`
- Build command: `bun run build`
- Output directory: `.svelte-kit/cloudflare`
- Node build version: `22.12.x`
- Production branch: `main`
- Runtime compatibility flag: `nodejs_als` in `wrangler.jsonc`

- `wrangler.jsonc` contains no account IDs or secrets. It declares the Workers AI binding as `AI`
  and the Pages project name `minepanel`.
- Confirm Workers AI is enabled for the account and that the API token used for verification has
  Workers AI permission; `@cf/zai-org/glm-4.7-flash` must be callable in production.
- Roadmap translations are cached in Cloudflare Cache API by content hash (`locale`, track, SHA-256
  of translatable phase fields); a roadmap diff produces a new cache key, and missing AI bindings or
  failed translations fall back to the English source text.
- Local previews and `bun run parity` use `scripts/pages-preview.mjs`, which copies the build output
  to a temporary directory with a temporary config without the AI binding, so they do not need
  Cloudflare credentials. Cache API entries are per data center, so each colo warms a translation
  once per content hash.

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

## Continuous integration

`.github/workflows/ci.yml` classifies changed paths before running gates:

| Changed paths | Jobs |
|---------------|------|
| Documentation only (`README.md`, `AGENTS.md`, `LICENSE`, `docs/**`, `.github/FUNDING.yml`, `.vscode/**`) | `docs` — `bun run check:docs` (inline, reference-style, angle-bracket and root-absolute Markdown links, repository paths quoted in the docs including `path:line`, documented `package.json` scripts) and `bun run test:scripts` |
| Anything else | `build` — pinned Bun `1.3.14` and Node from `.node-version`, `bun install --frozen-lockfile`, `bun run check`, `bun run build`, Cloudflare Pages output assertions (`.svelte-kit/cloudflare`), `bun run check:docs`, `bun run test:scripts` |

An empty diff or an unclassifiable event (missing base, unknown object, diff failure) falls back
conservatively to the full gate: the classifier never emits `code=false docs=false`, and the `gate`
job rejects any run where no gate was selected (`code` and `docs` both false), a selected job that
did not succeed, and an unselected job that was not `skipped`. `workflow_dispatch` runs both gates.
Pull-request runs cancel superseded runs of the same ref; pushes to `main` serialize. The Bun
install cache is cached by `bun.lock` hash; the `gate` job is the always-run aggregate status.

`bun run parity` (Playwright) is **owner-gated**, not part of the default PR/push path: it renders
the built Cloudflare worker through `wrangler pages dev` (a workerd-capable host). For deterministic
runs, `scripts/pages-preview.mjs` serves committed snapshots from `tests/fixtures/roadmaps/` on a
loopback HTTP server and passes the base URL to the worker as `ROADMAP_BASE_URL`; the worker still
runs its normal fetch/validation path (the absent mobile snapshot returns 404, preserving the
planned state), and Playwright stubs `avatars.githubusercontent.com` bytes and the Umami origin
while keeping the request assertions. Production leaves `ROADMAP_BASE_URL` unset, so it fetches the
live `raw.githubusercontent.com` default. The scheduled `.github/workflows/upstream-roadmaps.yml`
workflow runs `bun run check:upstream` against the real URLs (200 + `parseTrackEnvelope`; mobile 404
reported as expected) without gating PRs or main pushes. Run parity locally with Chromium installed
(`bunx playwright install chromium`), or dispatch the workflow manually from the Actions tab.
Offline gates in CI (`check`, `build`) stay mandatory and are never skipped silently.

## Local pre-push gate

`.githooks/pre-push` (tracked, executable) runs `scripts/pre-push.mjs`. Install the shared dispatcher
with `bun run hooks:install`; verify with `bun run hooks:check`. It lives in the repository common
hooks directory, is shared by every linked worktree, resolves the active worktree at push time and
never modifies `core.hooksPath` (local or global). One existing legacy `pre-push` hook is preserved
as `pre-push.pre-minepanel-legacy` and chained. Never bypass it with `--no-verify`.

The hook validates the outgoing OID(s) from git's pre-push input in a temporary detached worktree:
documentation-only changes run the pushed tree's own `check:docs` and record coverage `docs`;
everything else (new branches, tags, multiple refs, unknown base) runs `bun install --frozen-lockfile`,
`check:docs`, `check`, then probes `workerd --version` and runs `build` with Cloudflare Pages output
assertions (coverage `full`). The build runs the Cloudflare adapter through `workerd`; only the
explicit arm64 tcmalloc abort signature (`MmapAligned() failed` / `Out of memory trying to allocate
internal tcmalloc data`, SIGABRT/134) is recorded as `check-only: build unsupported on this host`
coverage. A missing `workerd` binary after install, a probe timeout or any other crash fails the
validation and is never cached. The CI `build` job remains authoritative for the Cloudflare Pages
output. A target tree that lacks the tracked hook or `scripts/check-docs.mjs` fails closed instead of
skipping validation.

The per-repository lock is only reclaimed when its recorded pid is no longer alive (a live pid is
respected however long it runs); a corrupt lock without a usable pid is reclaimed after 15 minutes.
Successful runs are cached per commit under
`${XDG_CACHE_HOME:-~/.cache}/minepanel-pre-push/site-<repo-key>/`; the key covers the OID, the
changed paths, the hook and checker files read from the pushed OID tree (not the working tree) and
the local Node/Bun versions. Failures are never cached. `parity` is not run by the hook (see above)
— it stays a manual, network-dependent gate.

## Verification

- `https://minepanel.xyz/` and `https://minepanel.xyz/<locale>` render the localized homepage;
  `https://minepanel.xyz/privacy` and `https://minepanel.xyz/<locale>/privacy` render the Privacy
  Notice at runtime. English is unprefixed, `/en` redirects to `/`, and the unprefixed routes fall
  back to `minepanel_locale`, then `Accept-Language`, then English; responses set
  `Content-Language` and `Vary: Accept-Language, Cookie`.
- Every page emits a self-canonical URL and `hreflang` alternates for all 20 locales plus
  `x-default`; localized metadata includes `og:locale` and structured-data `inLanguage`.
- `https://minepanel.xyz/robots.txt` permits normal indexing and points crawlers to the sitemap.
- `https://minepanel.xyz/sitemap.xml` lists all 40 localized homepage and privacy URLs with
  `xhtml:link` alternates and `x-default`.
- `https://minepanel.xyz/llms.txt` provides a curated project and repository reference for AI systems.

- `bun run check` validates the Svelte and TypeScript source.
- `bun run build` produces `.svelte-kit/cloudflare`.
- `bun run check:docs` validates documentation links (inline, reference-style, angle-bracket and root-absolute routes), quoted repository paths and documented scripts.
- `bun run test:scripts` runs the `node --test` suites for the local gate scripts.
- `bun run parity` runs the Playwright behavior, accessibility, responsive, asset, and data-layer suite.

The homepage advertises `/llms.txt` with the standard `describedby` link relation as an additive, consumer-dependent discovery hint; it is not required for search indexing.

The homepage does not claim zero platform-level data collection. Cloudflare may process request and
security logs, and GitHub may process the runtime's public-content requests. See `/privacy` for the
scope and limits of the site's data processing.
