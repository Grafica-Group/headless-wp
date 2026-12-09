# Commission 2254: headless WordPress portfolio piece (Tallowmere Kitchens)

| Field | Value |
|---|---|
| Session | Claude Code, Opus 5.5, Darwin, working directory `.` (the repository root); 08/12/2026 22:28 to 23:35 CST |
| Commission | 2254, from PM 12.08.08, «C2254 Portfolio headless WordPress» |
| Rows | `plans/10-growth.md` row 15 (portfolio piece 2) |
| Repository | `Grafica-Group/headless-wp`, private, created by this session (delegated) |
| Preview | https://tallowmere-headless.luis-gallego.workers.dev (noindex) |
| Reserved acts | none crossed |

Acts 1 and 2 of the close (`census/reconcile-issues.py`, `bin/verify.sh`) do not exist outside `gestion`; this report
lives in `headless-wp/reports/` and a pointer goes to `gestion/inbox/`.

## Premises and first reply

Read at the start: clock Tue 08/12/2026 22:28 CST, node v26.13.1, `npx wrangler --version` 4.172.1 (exit 0). The folder
`~/proyectos/headless-wp` and the remote repository were both absent, so the premises held. WordPress runs in WordPress
Playground (`@wp-playground/cli` 3.1.68, PHP 8.3, WordPress 7.2 measured then pinned); Docker is absent on this Mac.

## What was built

- **Client:** Tallowmere Kitchens, a fictional US regional restaurant group with four locations (Cincinnati, Louisville,
  Madison IN, Huntington WV). A web search found no business named Tallowmere; «Cinder & Vine» was dropped for two
  near namesakes. Phones sit in the fictional 555 range, e-mail on `.example` (for example hello [at] tallowmere.example).
- **Pages:** Home, Our story, Menu, Locations (plus one page per location), Private events, Contact; also search,
  credits, 404 and the preview routes.
- **Content model in WordPress** (mu-plugin `wordpress/mu-plugins/tallowmere-headless.php`): CPT `location`, CPT
  `menu_item` at REST base `dishes` (core owns `menu-items` and answers anonymous readers 401), taxonomy
  `menu_section`, registered page meta. Seeded: 6 pages, 4 locations, 16 dishes, 5 sections, 9 media.
- **Front end:** Next.js 16.5.1 App Router, React 19.3.1, TypeScript 6.0.3 strict with `noUncheckedIndexedAccess`.
  ISR with cache tags; on-demand revalidation from a WordPress webhook signed with HMAC sha256 and a 300 s age limit.
  Editor previews through draft mode, with a token bound to the one post. Image pipeline to WebP at 9 widths with a
  custom loader. Search over the content. JSON-LD (Restaurant per location, Menu, Organization, BreadcrumbList).
- **Pictures:** nine CC0 photographs from Wikimedia Commons, each in `wordpress/seed/media/credits.json` and shown at
  `/credits`. One candidate was rejected for a real brand sign; one is cropped to hide a sign.
- **Deploy:** OpenNext Cloudflare 1.20.20 to the Worker `tallowmere-headless`; current version
  `e8e42487-1830-4848-9a34-24c903e22c93` (built from `82386bf`). No secret is set on the Worker; an unsigned
  `POST /api/revalidate` answers 503 and `GET` answers 405. Rollback: `npx wrangler rollback`.
- **Docs:** `README.md` (architecture, trade-offs against a classic theme, how each check is known to work), a short
  `CLAUDE.md`, `docs/design-review.md`, `docs/deployed-run.md`, `docs/fonts.md`.

## Checks, each with its red

| Check | Green | Red provoked on purpose |
|---|---|---|
| CI on `main` | runs 48234702705 (`3edb452`), 48235645477 (`82386bf`), 48236303964 (`2e22b00`): all three jobs success | branch `red/planted-type-error`, run 48235668306: failed at «TypeScript (strict)», later jobs skipped |
| `scripts/redgreen.sh` | exit 0 on the tree that became `82386bf`: 7 reds caught, 3 greens | the 7 reds: planted type error; extra cache tag in the PHP; planted route answering 200; orphan guard removed; `--ink-2` below contrast; em dash in the snapshot; `SITE_INDEXABLE=true` |
| Unit (vitest) | 18 passed | inside redgreen (tag contract drift) |
| e2e (Playwright) | 40 passed with WordPress live, exit 0; 37 passed against the deployed URL, exit 0 | made-up route 404; live: webhook paused leaves the page stale, forged signature 401, preview token for another post 401, preview without draft mode 404, another post's preview with the draft cookie 404 |
| Preview reads | 7 pages 200 with `x-robots-tag: noindex, nofollow` and meta noindex; media noindex; `robots.txt` `Disallow: /` | made-up route 404, still noindex |
| Lighthouse mobile 13.7.0 | `/` 98/100/100, `/menu` 100/100/100, `/locations/louisville` 100/100/100 (performance, accessibility, best practices); CLS 0 | CPU slowed 20x on `/` reads performance 75, so the reading can fall below 95 |
| Lighthouse SEO | 69 on all three | the only failing audit is `is-crawlable`, the noindex the preview must carry |
| gestion `census/design-check.mjs` | 11 pages at 375, 768, 1440: 0 findings, 187 pictures | em dash planted in HTML and payload: exit 1; `object-fit: fill` forced: 7 STRETCHED, exit 1 |
| gitleaks 8.30.1 | staged scan and `gitleaks git .` exit 0 before the first push | a `github-pat` decoy added with `git add -f`: the hook refused, `git commit` exit 1 |

Lighthouse was read on version `80dbf91f`; `e8e42487` changed no page code that Lighthouse reads, which is an
inference, not a re-read.

## Critic (Sonnet, RULE_Critic) on the README

Round 1 found 4 P1: (1) the draft-mode cookie opened any post's preview, a real security fault, fixed in code with a
live red; (2) the red/green claim was wider than the script; (3) previews were claimed full for every type; (4) CI was
called «as deployed». P2: no `per_page` pagination; term edits sent no webhook; wording. All were fixed. The re-check
round found the 4 P1 resolved and no new P1; its P2s were applied (CI job renamed «build and e2e (snapshot, on Node)»,
the red/green line cites its commit, `docs/deployed-run.md` added).

## Design Reviewer Checklist (Google Doc, read whole)

`docs/design-review.md`: 94 items, 74 pass, 2 partial, 18 n/a, 0 fail, counted by a script. The partials: no brand guide
exists for a fictional client; the menu page's section bar on a phone is a scroll strip whose last label is cut at the
edge.

## For Luis's decision

1. The Worker `tallowmere-headless` stays up as the preview. Deleting it is yours (`npx wrangler delete`).
2. The branch `red/planted-type-error` stays on the remote as the record of the planted red. Deleting it is yours.
3. DS37 (curate during the build): screenshots were read only after the first full build, not section by section.

Method failure: I typed figures and versions before measuring them (WordPress «6.9» from memory, the checklist counts
95/70/23), and the first design-check plant was erased by hydration, so that red read clean until I planted it in the
React payload too; each was caught by a later measure, not by the first one. The Playground login failure on 6 workers
is fixed by running 1 worker, but its cause is inferred, not proven.

Filed: PARA none - code and report live in the repository `headless-wp`, no client file · Drive none - fictional client, nothing to share · Asana none - no act left outside a session, the two deletions above are optional · claude.ai none - Claude Code session, no claude.ai project
PARA: none — fictional client and portfolio piece; no client deliverable to file
Deposit bytes above this line: 7207 · sha256 above this line: 9ea937b3844e52365748a8b413614100bc95f58f7c512d02d6024dfc7653ec70
