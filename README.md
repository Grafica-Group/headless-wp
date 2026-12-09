# Tallowmere Kitchens: headless WordPress with Next.js

A reference build of a headless WordPress site for a restaurant group: WordPress models and edits the content,
a Next.js App Router front end renders it statically, and a signed webhook from WordPress refreshes exactly the
pages an editor changed. **Tallowmere Kitchens is a fictional client.** Its name, people, addresses and dishes do
not exist; phone numbers sit in the 555-0100 range reserved for fiction and e-mail uses the reserved `.example`
domain. The photographs are real, CC0, credited at `/credits`.

**Preview (noindex):** https://tallowmere-headless.luis-gallego.workers.dev

| | |
|---|---|
| CMS | WordPress 7.2 (measured, pinned) in WordPress Playground (PHP 8.3 compiled to WebAssembly, SQLite), one must-use plugin |
| API | WordPress REST API (`wp/v2`), plus two routes of the plugin's own (draft preview, last webhook) |
| Front end | Next.js 16.5 App Router, React 19, TypeScript strict (`noUncheckedIndexedAccess` on) |
| Rendering | Static generation with ISR (1 hour) and on-demand revalidation by cache tag |
| Hosting | Cloudflare Workers through OpenNext, static assets on the Workers asset store |
| Tests | Vitest (18 unit), Playwright (37 end to end, plus 3 that need a live WordPress), axe-core for WCAG 2.2 AA |
| CI | GitHub Actions: types, lint and unit; the build and e2e as deployed; the whole stack with WordPress running |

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
PHP and fails if WordPress could send a tag the front end would drop. Pages also revalidate on their own after an
hour, so a missed webhook costs at most an hour of staleness, never a stale site.

**Previews.** WordPress's Preview button points at `/api/preview?id=&type=&token=`. The token is an HMAC of the
post id with a second secret, so a leaked link opens that one draft only. The route turns on Next's draft mode (a
cookie for that browser) and redirects to `/preview/[type]/[id]`, which reads the newest autosave server to server
with the secret in a header. Previews are never cached and never indexed.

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
| Speed | PHP renders each uncached request; page cache plugins help | Static HTML from the edge; Lighthouse mobile 98 to 100 measured on the preview |
| Security surface | wp-admin, xmlrpc, every plugin's front end routes on the public domain | The public site has no PHP and no database; WordPress can sit behind a login or a private network |
| Editing | WYSIWYG, live preview, any plugin's blocks render | Same editor; previews work, but a block the front end does not know renders as its HTML only |
| Plugins | Forms, SEO, booking widgets install in minutes | Front end features are code: this site wrote its own search, form and structured data |
| Cost to run | One host | Two systems: a WordPress host and a front end host, two deploys, a webhook to watch |
| Cost to build | A theme | A theme's worth of components plus the API layer, previews and revalidation |
| Failure modes | The site is down when WordPress is | WordPress down means editing is down; the site keeps serving its last pages |
| Freshness | Immediate | Immediate through the webhook; up to an hour if a webhook is lost |

Choices made here, and what was ruled out:

- **REST API over WPGraphQL.** REST is in core, so the CMS needs one must-use plugin and no third party. WPGraphQL
  would cut over-fetching to one query per page; at 6 pages and 26 records it does not pay for the extra plugin.
- **Search over normalized content, not `/wp/v2/search`.** Core search is a `LIKE` over title and body: it cannot
  find a dish by "vegan" (a meta field) or a room by its city, and the preview has no WordPress to ask. At thousands
  of records this moves to a search service.
- **Images made at build time** (`scripts/media.mjs`, sharp, WebP at nine widths, 2x served) instead of a runtime
  optimizer. Cloudflare's runtime image service is a paid product; the cost here is that a picture uploaded after a
  build has no derivatives until the next build.
- **OpenNext on Workers over a static export.** `output: 'export'` cannot host the webhook, the preview route or
  server rendered search, so it would have needed a second, reduced build. OpenNext keeps one build.
- **Static-assets ISR cache on the preview** instead of KV or R2: the preview has no CMS to revalidate from, and R2
  may require a payment method. A production deploy with a reachable WordPress uses the KV or R2 cache and a tag cache.
- **No map tiles.** Each location shows a drawn map in the brand's colours with a directions link; a tile service
  needs a key per client, and a fictional client has none.

## Run it

Needs Node 22 or later. No Docker: WordPress runs in WebAssembly.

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
SITE_URL=https://tallowmere-headless.luis-gallego.workers.dev npm run cf:build && npx wrangler deploy
```

## Checks, and how each one is known to work

`scripts/redgreen.sh` plants one fault per check and requires that check, by name, to fail; then it requires the
clean tree to pass. Last run: every plant caught.

| Check | Where | Its plant |
|---|---|---|
| TypeScript strict | `npm run typecheck`, CI | a string assigned to a number |
| Webhook and front end agree on tags | `tests/unit/tags.test.ts` | WordPress sends a tag the front end refuses |
| A made-up route is a 404 | `tests/e2e/pages.spec.ts` | a route that should not exist answers 200 |
| No layout fault at 10 widths (375 to 1440, each side of the 769, 992 and 1025 breakpoints) | `tests/e2e/layout.spec.ts` | the fix for a clipped two word title undone |
| WCAG 2.2 AA (axe), all pages, desktop and phone | same | muted text lightened under 4.5:1 |
| No dash or guillemet in any text, alt, meta or JSON-LD | same | an em dash in the CMS export |
| Every page noindex on the preview | `tests/e2e/pages.spec.ts` | the build marked indexable |
| ISR: content stays cached without a signed webhook, then is fresh | `tests/e2e/live.spec.ts` | webhook paused, then a forged signature (both inside the test) |
| Preview: a signed link shows the draft | same | a token for another post; the preview page without draft mode |

Also covered: focus rings at 3:1 on every tab stop, hover text at 4.5:1, the skip link, the phone menu (full height,
focus held inside, Escape), the floating calls to action (hidden until the hero has scrolled past, at most two, no
bar behind them), pictures served at twice their shown size, reduced motion, structured data, the sitemap's dates,
search, and the contact form's errors (not red, each explained).

## Layout

```
app/                 routes; api/revalidate and api/preview are the integration points
components/          header, phone menu, hero, cards, map, footer
lib/content/         source (live or snapshot), normalize (the only WordPress-shaped code), search, tags
lib/signature.ts     HMAC for the webhook and preview links (Web Crypto: Node and Workers alike)
wordpress/           the must-use plugin, the Playground blueprint, the seed and its pictures
scripts/             wp-up, snapshot, media, brand-assets, redgreen
tests/unit, tests/e2e
```

## Known limits

- The contact form validates and confirms but sends nothing: a fictional client has no mailbox.
- The preview cannot show live revalidation; CI's `live` job and `tests/e2e/live.spec.ts` are where it is shown.
- A block the front end has no component for is rendered as WordPress's HTML, with scripts and inline handlers
  stripped (`components/Prose.tsx`). A production build would map the blocks an editor may use.
- Playground keeps its database in memory: every start is a fresh, seeded site.
