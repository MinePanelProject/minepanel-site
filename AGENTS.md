# AGENTS.md: MinePanel Site

## 1. Overview

This repository is the public marketing site for MinePanel, the self-hosted Minecraft server
management panel for admins and players, served at `https://minepanel.xyz` by Cloudflare Pages
through `@sveltejs/adapter-cloudflare`. It is presentation plus one runtime data load. It is **not**
the web app (`minepanel-pwa`) and it contains no backend, no authentication and no user data.

Read these before changing anything:

| Question | File |
|----------|------|
| What is this repository for, and how is it deployed? | [`README.md`](./README.md), [`docs/deployment.md`](./docs/deployment.md) |
| What do the implementation repositories currently do? | [`minepanel-backend/SPEC.md`](https://github.com/MinePanelProject/minepanel-backend/blob/master/SPEC.md), [`minepanel-pwa/SPEC.md`](https://github.com/MinePanelProject/minepanel-pwa/blob/master/SPEC.md) |
| What is actually shipped vs planned? | the roadmap files published by those repositories |

## 2. Structure and ownership rules

```text
src/hooks.server.ts  locale resolution, html lang/dir, Content-Language, Vary
src/params/        locale route matcher for the optional [[locale=locale]] prefix
src/routes/        +layout.{ts,svelte}, +layout.server.ts, [[locale=locale]]/+page.*,
                     [[locale=locale]]/privacy/, sitemap.xml/
src/lib/components/  Nav, Hero, Brand, Button, Badge, SectionHeading, TerrainDivider, Features,
                     Roles, RoleCard, SelfHost, Team, Footer, roadmap/
src/lib/data/        site-content.ts (local typed copy), types.ts, endpoints.ts, validate.ts,
                     load-site-data.ts, structured-data.ts
src/lib/i18n/        locales.ts, messages.ts, messages/*.json (20 locales)
src/lib/styles/      tokens.css, global.css, primitives.css, roadmap.css, sections.css
static/              fonts, robots.txt, llms.txt, images, interactions.js
tests/               Playwright behavior, accessibility, asset and data-layer suite
docs/                deployment notes
```

* **Presentation content is owned here** in `src/lib/data/site-content.ts` (typed, local). Changing copy
  requires a site deployment.
* **Implementation progress is owned elsewhere.** Only `roadmap.json` files are fetched, at request
  time, in the Cloudflare runtime, never from the browser. A roadmap update must never require a site
  deployment, and this repository must never restate implementation status in its own copy.
* **Localization is keyed in `src/lib/i18n/messages/*.json`.** Keep all 20 locale files in sync with
  `en.json`. English pages live at `/` and `/privacy`; other locales use `/<locale>` and
  `/<locale>/privacy`, while `/en` redirects to the unprefixed URL. The request locale comes from
  the path when present, then the `minepanel_locale` cookie, then `Accept-Language`, then English.
  UI copy, metadata, and the privacy notice are translated; navbar labels and team roles
  intentionally remain in English. Keep self-canonical URLs, `hreflang` alternates (including
  `x-default`), structured-data `inLanguage`, `og:locale`, and sitemap alternates in lockstep.
  `/sitemap.xml` must list all localized homepage and privacy URLs with `xhtml:link` alternates.
  Remote roadmap phase content is translated only through the content-hash cache in
  `src/lib/i18n/roadmap-translation.ts`; never edit or replace the authoritative English
  `roadmap.json` files in the owning repositories. The navbar language switch calls
  `window.minepanelSetLocale(locale)`, which stores the choice in `localStorage` and the cookie
  and navigates to the localized path.
* **A `roadmap.json` is the published projection of the owning repository's `ROADMAP.md`.** When copy
  in this repository describes what is shipped, verify it against the owning repository's `SPEC.md`
  and code, never against the roadmap's presence alone, since a roadmap records intent, not current
  behavior. If the two disagree, report the discrepancy; the implementation repository resolves it.

## 3. Commands

```bash
bun install
bun run dev            # Vite dev server
bun run check          # svelte-check (must stay at 0 errors/warnings)
bun run build          # Cloudflare Pages output in .svelte-kit/cloudflare
bun run parity         # Playwright behavior + data-layer suite (spawns wrangler pages dev on :8788)
bun run pages:preview  # serve the build locally
```

Run `bun run check`, `bun run build` and `bun run parity` before claiming a change is done. The parity
suite asserts specific public copy, links, `llms.txt` contents and roadmap data-layer behaviour;
changing those strings intentionally means updating the assertions in the same change.

Node is pinned by `.node-version` and `package.json#engines` (22.12.x).

## 4. Red Lines

- **Never fetch site content from the browser.** Homepage data is fetched server-side in the
  Cloudflare runtime with a per-source timeout; a failed source must degrade only its own section.
- **Analytics are limited to the anonymous, cookieless, self-hosted Umami instance** (aggregate usage
  and masked, anonymized session replays; disclosed in `/privacy`). Never add advertising, marketing
  pixels, profiling, contact forms, or analytics cookies. The only permitted browser storage is the
  first-party `minepanel_locale` cookie and `localStorage` preference for language selection; never
  write other site data to `localStorage`/`sessionStorage` (the analytics script only reads the
  standard `umami.disabled` opt-out flag). The privacy notice describes the actual processing surface;
  if the surface changes, the notice and `/privacy` copy change with it.
- **Never add a remote font, script or asset host** without a documented reason; fonts are self-hosted
  from `static/fonts/` under the SIL Open Font License, GitHub-hosted team avatars are the only
  intentionally remote images, other team avatars are local assets under `static/`, and the Umami
  analytics scripts are the documented remote-script exception (see `/privacy`).
- **Never claim unshipped behaviour as shipped**, and never soften a limitation into a promise. If a
  capability is exploratory, say so or omit it; if it is committed, it must match the owning
  repository's `ROADMAP.md`.
- **Never use `docker-compose` (v1) in copy or commands**: the shipped deployment uses
  `docker compose` (v2); the file name `docker-compose.yml` is the only hyphenated form.
- **Never publish an unverified roadmap fact** by editing `roadmap.json` here: that file belongs to the
  implementation repository. Editing it in this repository has no effect on the live site.
- **Never commit secrets or account identifiers.** `wrangler.jsonc` must stay free of account IDs and
  secrets.
- **Never let the site imply MinePanel hosts Minecraft servers.** It is self-hosted software; the
  hosted web app is a client for operator-run backends.
