# MinePanel Site

SvelteKit site for [minepanel.xyz](https://minepanel.xyz), the public site for MinePanel: a self-hosted Minecraft server management panel for admins and players.

Static content is owned by this repository in typed TypeScript; roadmap data is fetched server-side
from the implementation repositories at request time, so a roadmap update needs no site deployment.

## Requirements

- [Bun](https://bun.sh) for installing and running scripts
- Node 22.12.x (see `.node-version` and `package.json#engines`)

## Commands

```bash
bun install            # install dependencies
bun run dev            # Vite dev server with HMR
bun run check          # svelte-check type checks
bun run build          # build the Cloudflare Pages output
bun run pages:preview  # serve the build locally (wrangler pages dev)
bun run parity         # Playwright behavior/accessibility suite
bun run check:upstream # scheduled live check of the upstream roadmap URLs
bun run check:docs     # documentation link/path/script integrity check
bun run test:scripts   # node --test suites for the gate scripts
bun run hooks:install  # shared local pre-push hook (once per clone)
bun run hooks:check    # verify the installed local pre-push hook
```

## Structure

```
src/
  routes/     # localized homepage, /privacy, sitemap; runtime roadmap loader
  lib/        # components, typed site content, roadmap data layer, 20 i18n dictionaries, styles
static/       # fonts, images, robots.txt, llms.txt, interactions.js
tests/        # Playwright behavior and data-layer tests
docs/         # deployment and implementation notes
```

## Roadmap data

`loadSiteData()` fetches and validates `roadmap.json` at runtime from
[`minepanel-backend`](https://github.com/MinePanelProject/minepanel-backend/blob/master/roadmap.json),
[`minepanel-pwa`](https://github.com/MinePanelProject/minepanel-pwa/blob/master/roadmap.json), and the
planned `minepanel-mobile` when it publishes one. Each track has an independent timeout and validation:
missing or invalid sources degrade only their own track. There are no browser-side GitHub calls and no
star counter.

## Deployment

Hosted on **Cloudflare Pages**, connected to this repository: production branch `main`, build
`bun run build`, output `.svelte-kit/cloudflare`, Node 22.12.x. The homepage and `/privacy` render at
runtime (`prerender = false`) and send `no-cache, must-revalidate`; static assets and the sitemap are
prerendered. Details: [`docs/deployment.md`](./docs/deployment.md).

## Localization and privacy

20 locales with path prefixes (English unprefixed, `/it`, `/it/privacy`, …), runtime locale resolution
and server-side translated roadmap labels. Analytics is anonymous, cookieless and self-hosted; the
full notice is served at [`/privacy`](./src/routes/%5B%5Blocale=locale%5D%5D/privacy/+page.svelte).
Implementation detail: [`docs/content-and-i18n.md`](./docs/content-and-i18n.md).

## Related projects

- [`minepanel-backend`](https://github.com/MinePanelProject/minepanel-backend): self-hosted NestJS API, PostgreSQL, Caddy, Docker orchestration
- [`minepanel-pwa`](https://github.com/MinePanelProject/minepanel-pwa): hosted dashboard / PWA at [app.minepanel.xyz](https://app.minepanel.xyz)

## License

MIT. See [LICENSE](./LICENSE).
