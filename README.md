# Tallowmere Kitchens: headless WordPress with Next.js

A reference build of a headless WordPress site for a restaurant group: WordPress models and edits the content,
a Next.js App Router front end renders it statically, and a signed webhook from WordPress refreshes exactly the
pages an editor changed. **Tallowmere Kitchens is a fictional client.** Its name, people, addresses and dishes do
not exist; phone numbers sit in the 555-0100 range reserved for fiction and e-mail uses the reserved `.example`
domain. The photographs are real, CC0, credited at `/credits`.

**Preview (noindex):** https://tallowmere.grafica.group (the earlier address, tallowmere-headless.luis-gallego.workers.dev,
answers a 301 to it, from `cf-worker.mjs`)

**What this proves, and what it does not.** Proven in CI and locally, with WordPress running: an editor's publish
refreshes the page through a signed webhook, a forged or missing signature changes nothing, and a preview link opens
its own draft and no other. The public preview is a build from a content export (WordPress runs in Playground and
cannot be reached from Cloudflare), so on it the pages are prerendered and the webhook answers 503 by design.
Revalidation on the Workers runtime itself is not exercised here; see "Known limits".

| | |
|---|---|
| CMS | WordPress 7.2 (pinned with `--wp 7.2`, Playground CLI 3.1.68) in WordPress Playground (PHP 8.3 compiled to WebAssembly, SQLite), one must-use plugin |
| API | WordPress REST API (`wp/v2`), plus two routes of the plugin's own (draft preview, last webhook) |
| Front end | Next.js 16.5 App Router, React 19, TypeScript strict (`noUncheckedIndexedAccess` on) |
| Rendering | Static generation with ISR (1 hour) and on-demand revalidation by cache tag |
| Hosting | Cloudflare Workers through OpenNext, static assets on the Workers asset store |
| Tests | Vitest (18 unit), Playwright (37 end to end, plus 3 that need a live WordPress), axe-core for WCAG 2.2 AA |
| CI | GitHub Actions: types, lint and unit; the snapshot build and e2e on Node; the whole stack with WordPress running |

## The site

Six pages, every one editable in WordPress: Home, Our story, Menu, Locations, Private events, Contact. Two content
types and a taxonomy carry the structured parts:

| WordPress | REST route | Fields | Rendered as |
|---|---|---|---|
| `location` (post type) | `/wp/v2/locations` | street, city, state, ZIP, phone, e-mail, opening hours (JSON), latitude, longitude, private room size | `/locations`, `/locations/[slug]` with a `Restaurant` in JSON-LD |
| `menu_item` (post type) | `/wp/v2/dishes` | price, dietary tags, featured flag, the locations that serve it | `/menu` grouped by section, with a `Menu` in JSON-LD; featured dishes on the home page |
| `menu_section` (taxonomy) | `/wp/v2/menu-sections` | display order | the menu's sections and its sticky section bar |
| `page` | `/wp/v2/pages` | eyebrow, lede, SEO description, featured image | each page's hero and body |

The dish route is `dishes`, not `menu-items`: WordPress core already owns `/wp/v2/menu-items` for navigation menus
and answers it with 401 to anonymous readers, which is how this was found.

Also: site search (`/search`), editor previews of unpublished drafts, build-time image optimisation, structured
data (Organization, WebSite with SearchAction, Restaurant, Menu, BreadcrumbList), a sitemap whose dates come from
the content, a contact form validated on the server, and a full height phone menu.

## How a change reaches the page

```
 Editor saves in wp-admin
        │
        ▼
 WordPress (mu-plugin)                                   Next.js
 transition_post_status ── at shutdown ──► POST /api/revalidate
   body: {type, slug, tags, sent}           │  1. HMAC-SHA256 of the raw body, constant-time compare  → 401
   header: x-tallowmere-signature           │  2. sent within 5 minutes (no replay)                    → 400
                                            │  3. only tags this site issues (page:about, menu, …)     → 400
                                            ▼
                                  revalidateTag(tag, { expire: 0 })
                                            │
 Next visitor ─────────────────────────────►│ cache miss on the tagged fetches, page re-rendered once,
                                            │ then static again until the next publish or the hour
```

Every fetch to WordPress carries tags (`lib/content/source.ts`): `pages` and `page:<slug>`, `locations` and
`location:<slug>`, `menu`. The plugin sends the tags a post touches (`tallowmere_tags_for`); a unit test reads the
PHP and fails if WordPress could send a tag the front end would drop. Renaming, reordering, adding or removing a
menu section sends the menu's tags too. Pages also revalidate on their own after an hour (configured; that fallback
is not exercised by a test), which bounds what a lost webhook costs: delivery is one POST with a 5 second timeout,
no retry, and the last result is kept in WordPress (`/wp-json/tallowmere/v1/last-webhook`).

**Previews.** WordPress's Preview button points at `/api/preview?id=&type=&token=`. The token is an HMAC of the
post id with a second secret. The route turns on Next's draft mode (a cookie for that browser) and redirects to
`/preview/[type]/[id]?token=`, which checks the token again before it reads the newest autosave server to server:
the cookie alone opens no other post, so a leaked link opens that one draft only (`tests/e2e/live.spec.ts` plants
the cross-post case). Previews are never cached and never indexed. A page previews in full; a location or a dish
previews as its title, summary and picture only.

## Two sources, one shape

`lib/content/source.ts` reads WordPress when `WP_URL` is set, and `content/snapshot.json` when it is not. The
snapshot is the raw REST output of the same routes, written by `scripts/snapshot.mjs`, so both paths go through the
same normalizer (`lib/content/normalize.ts`), the only file that knows WordPress's JSON shape.

The public preview is built from the snapshot because the CMS runs in WordPress Playground on a laptop and in CI,
and nothing on Cloudflare can reach it. That is a limit of this demonstration, not of the architecture: point
`WP_URL` at a hosted WordPress and the same build becomes live.

## Trade-offs against a classic theme

A classic (PHP) theme is the right answer for most restaurant sites. This build is worth its cost only when one of
the gains below matters to the client.

| | Classic theme | This build |
|---|---|---|
| Speed | PHP renders each uncached request; page cache plugins help | Static HTML from the edge; Lighthouse mobile performance 98 to 100 on three pages of the preview, 08/12/2026 (`lighthouse/summary.json`) |
| Security surface | wp-admin, xmlrpc, every plugin's front end routes on the public domain | The public site has no PHP and no database; WordPress can sit behind a login or a private network |
| Editing | WYSIWYG, live preview, any plugin's blocks render | Same editor; previews work, but a block the front end does not know renders as its HTML only |
| Plugins | Forms, SEO, booking widgets install in minutes | Front end features are code: this site wrote its own search, form and structured data |
| Cost to run | One host | Two systems: a WordPress host and a front end host, two deploys, a webhook to watch |
| Cost to build | A theme | A theme's worth of components plus the API layer, previews and revalidation |
| Failure modes | The site is down when WordPress is | Pages already rendered keep being served while WordPress is down (not tested here); a new build or an uncached page needs WordPress up |
| Freshness | Immediate | Immediate through the webhook; up to an hour if a webhook is lost |

Choices made here, and what was ruled out:

- **REST API over WPGraphQL.** REST is in core, so the CMS needs one must-use plugin and no third party. WPGraphQL
  would cut over-fetching to one query per page; at 6 pages and 26 records it does not pay for the extra plugin.
- **Search over normalized content, not `/wp/v2/search`.** Core search is a `LIKE` over title and body: it cannot
  find a dish by "vegan" (a meta field) or a room by its city, and the preview has no WordPress to ask. At thousands
  of records this moves to a search service.
- **Images made at build time** (`scripts/media.mjs`, sharp, WebP at nine widths, 2x served) instead of a runtime
  optimizer, to keep the preview on free plans. The cost: a picture uploaded after a build has no derivatives until
  the next build (`npm run snapshot` and a deploy).
- **OpenNext on Workers over a static export.** `output: 'export'` cannot host the webhook, the preview route or
  server rendered search, so it would have needed a second, reduced build. OpenNext keeps one build.
- **Static-assets ISR cache on the preview** instead of KV or R2: the preview has no CMS to revalidate from, and R2
  may require a payment method. A production deploy with a reachable WordPress uses the KV or R2 cache and a tag cache.
- **No map tiles.** Each location shows a drawn map in the brand's colours with a directions link; a tile service
  needs a key per client, and a fictional client has none.

## Run it

Needs Node 22 or later (CI uses 24). No Docker: WordPress runs in WebAssembly.

```sh
npm ci
npx playwright install chromium

# 1. The CMS, seeded with the content and pictures (admin / password at http://127.0.0.1:9400/wp-admin)
export TALLOWMERE_REVALIDATE_SECRET=$(openssl rand -hex 32) TALLOWMERE_PREVIEW_SECRET=$(openssl rand -hex 32)
npm run wp &

# 2. The front end against it
export WP_URL=http://127.0.0.1:9400
npm run build && npm start

# 3. The tests
npm run test:unit
npx playwright test               # everything, the live WordPress tests included
scripts/redgreen.sh               # every check shown failing on a planted fault, then passing
```

Without step 1 and with `WP_URL` unset, `npm run build` reads `content/snapshot.json`; that is how the preview is
built. `npm run snapshot` refreshes the export from a running WordPress.

Deploy the preview (from a machine already logged in to Wrangler):

```sh
SITE_URL=https://tallowmere.grafica.group npm run cf:build && npx wrangler deploy
```

## Checks, and how each one is known to work

`scripts/redgreen.sh` (about 4 minutes; it edits tracked files in place and restores them on exit, Ctrl-C included)
plants one fault per check below and requires that check, by its test name, to fail; then it requires the clean
tree to pass. Last run 09/12/2026 on commit `6d3da08`: 7 plants, 7 caught, clean suite green.

| Check | Where | Its plant in redgreen.sh |
|---|---|---|
| TypeScript strict | `npm run typecheck`, CI | a string assigned to a number |
| Webhook and front end agree on tags | `tests/unit/tags.test.ts` | WordPress sends a tag the front end refuses |
| A made-up route is a 404 | `tests/e2e/pages.spec.ts` | a route that should not exist answers 200 |
| No layout fault at 10 widths (375 to 1440, each side of the 769, 992 and 1025 breakpoints) | `tests/e2e/layout.spec.ts` | the fix for a clipped two word title undone; the plant is read at 1440, where the fault showed |
| WCAG 2.2 AA (axe), all pages, desktop and phone | same | muted text lightened under 4.5:1 |
| No dash or guillemet in any text, alt, meta or JSON-LD | same | an em dash in the CMS export |
| Every page noindex on the preview | `tests/e2e/pages.spec.ts` | the build marked indexable |

The WordPress-facing checks carry their reds inside the test itself, because they need Playground running
(`tests/e2e/live.spec.ts`, CI job `live`):

| Check | Its red, in the same test |
|---|---|
| ISR: a publish reaches the page through the webhook | the webhook paused: an edit in WordPress leaves the page as it was; then a forged signature: 401, page unchanged |
| Preview: a signed link shows the draft | a token for another post: 401; the preview page without draft mode: 404; another post with the draft cookie: 404 |

Lighthouse is a reading, not a CI gate: mobile, simulated throttling, three pages of the preview, 08/12/2026
(`lighthouse/summary.json`): performance 98, 100, 100; accessibility, best practices 100. SEO reads 69 on every
page because the only failing audit is "page is blocked from indexing", the preview's noindex on purpose. Its
control: the same home page with the processor slowed 20 times reads 75, so the reading can fall under 95.

Also covered: focus rings at 3:1 on every tab stop, hover text at 4.5:1, the skip link, the phone menu (full height,
focus held inside, Escape), the floating calls to action (hidden until the hero has scrolled past, at most two, no
bar behind them), pictures served at twice their shown size, reduced motion, structured data, the sitemap's dates,
search, and the contact form's errors (not red, each explained).

## Design review

Luis's Design Reviewer Checklist, every item marked with its evidence: `docs/design-review.md` (94 items:
74 pass, 2 partial, 18 not applicable, 0 fail).

## Layout

```
app/                 routes; api/revalidate and api/preview are the integration points
components/          header, phone menu, hero, cards, map, footer
lib/content/         source (live or snapshot), normalize (the only WordPress-shaped code), search, tags
lib/signature.ts     HMAC for the webhook and preview links (Web Crypto: Node and Workers alike)
wordpress/           the must-use plugin, the Playground blueprint, the seed and its pictures
scripts/             wp-up, snapshot, media, brand-assets, masters (one-off photo intake), redgreen
tests/unit, tests/e2e
```

## Known limits

- The contact form validates and confirms but sends nothing: a fictional client has no mailbox.
- CI runs the build and the e2e suite on Node (`next start`). The Workers bundle (`npm run cf:build`) was checked by
  running the same e2e suite against the deployed preview (37 passed, 08/12/2026, `docs/deployed-run.md`), but not in CI, and revalidation
  on Workers (which needs the KV or R2 cache and a tag cache) is not exercised anywhere in this repository.
- Changing a picture's alt text in the media library sends no webhook; it shows within the hour or on the next
  publish of a post that uses it.
- The preview cannot show live revalidation; CI's `live` job and `tests/e2e/live.spec.ts` are where it is shown.
- A block the front end has no component for is rendered as WordPress's HTML, with scripts and inline handlers
  stripped (`components/Prose.tsx`). A production build would map the blocks an editor may use.
- Playground keeps its database in memory: every start is a fresh, seeded site.
