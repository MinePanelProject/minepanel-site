# Content, localization and privacy: implementation notes

Reference notes moved out of the repository README. The public-facing summary stays in
[`README.md`](../README.md).

## Content and data loading

Static presentation content is owned by this repository in typed TypeScript at
[`src/lib/data/site-content.ts`](../src/lib/data/site-content.ts): metadata, the hero, core-feature
cards, admin/player role cards, the self-hosted architecture diagram, roadmap presentation labels,
team data, GitHub links and avatar assets. Static copy changes require a minepanel-site deployment.

`src/routes/[[locale=locale]]/+page.server.ts` calls `loadSiteData()` at runtime. The loader fetches
and validates only roadmap JSON from each implementation repository:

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
content fetch.

Runtime rendering: the homepage is intentionally not fully prerendered. Its server loader fetches
and validates current roadmap data, revalidating on every request (`no-cache, must-revalidate`) so new
deployments are immediately visible. Only the remote roadmap fetches are cached, at the Cloudflare
subrequest layer (2xx 10 minutes, 404 60 s, 5xx never). The `/privacy` route is rendered at runtime as
well so it can follow the request locale; the sitemap and static assets remain generated/static.

## Localization

Presentation copy, metadata, roadmap UI labels and the privacy notice live in
[`src/lib/i18n/messages/`](../src/lib/i18n/messages/) for 20 locales: English, Simplified Chinese,
Hindi, Spanish, Arabic, Bengali, Portuguese, Russian, Japanese, German, French, Indonesian, Turkish,
Korean, Vietnamese, Italian, Polish, Persian, Urdu, and Dutch. Arabic, Persian, and Urdu render RTL.

English pages live at `/` and `/privacy`; every other locale has an explicit path prefix such as
`/it` and `/it/privacy`. `/en` redirects to the unprefixed English URL. On unprefixed URLs,
`src/hooks.server.ts` resolves the request locale from the `minepanel_locale` cookie, then the
`Accept-Language` header (the browser/OS language), falling back to English; an explicit path locale
always wins. It sets the document `lang` and `dir`, `Content-Language`, and
`Vary: Accept-Language, Cookie`. The navbar includes a native-language selector (desktop before
GitHub, mobile before the menu button). Selecting a locale calls `window.minepanelSetLocale(locale)`,
which stores the choice in `localStorage` and the `minepanel_locale` cookie, then navigates to the
localized path. Navbar labels and team roles intentionally remain in English in every locale.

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

The site has no advertising, profiling, marketing tracking, contact form, or analytics cookies. It
stores a first-party preference cookie and `localStorage` entry named `minepanel_locale` to remember
the selected language; the analytics script only reads the standard `umami.disabled` opt-out flag.
Anonymous, cookieless usage statistics (aggregate page views, click positions, scroll depth) and
masked, anonymized session replays are processed by a self-hosted Umami instance; this is the only
analytics the site uses, input fields are masked, and sensitive areas are excluded from recording.
The project fonts are served from `static/fonts/` under the SIL Open Font License, so normal homepage
loads do not request Google Fonts. Team avatars for members with a GitHub profile are dynamically
loaded from GitHub's avatar service (`avatars.githubusercontent.com`); the other team avatar is served
from this site. The analytics scripts load from `umami.okazakee.dev`. See
[`src/routes/[[locale=locale]]/privacy/+page.svelte`](../src/routes/%5B%5Blocale=locale%5D%5D/privacy/+page.svelte)
for the full notice.
