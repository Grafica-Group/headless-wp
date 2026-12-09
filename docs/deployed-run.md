# Reads of the public preview

**08/12/2026 23:25 CST**, version `e8e42487-1830-4848-9a34-24c903e22c93`, built from commit `82386bf` with
`SITE_URL=https://tallowmere-headless.luis-gallego.workers.dev npm run cf:build && npx wrangler deploy`.

1. `BASE_URL=https://tallowmere-headless.luis-gallego.workers.dev npx playwright test --grep-invert @live`:
   **37 passed**, exit 0.
2. Anonymous `curl`, status and `X-Robots-Tag`:

| Path | Status | X-Robots-Tag |
|---|---|---|
| `/` | 200 | noindex, nofollow |
| `/about` | 200 | noindex, nofollow |
| `/menu` | 200 | noindex, nofollow |
| `/locations` | 200 | noindex, nofollow |
| `/locations/louisville` | 200 | noindex, nofollow |
| `/private-events` | 200 | noindex, nofollow |
| `/contact` | 200 | noindex, nofollow |
| `/this-route-does-not-exist` | 404 | noindex, nofollow |
| `/media/tallowmere-tavern-1280.webp` | 200 | noindex, nofollow |

   `POST /api/revalidate` unsigned: 503 (no secret on the preview, by design). `/robots.txt`: `Disallow: /`.
3. gestion `census/design-check.mjs` over a mirror of 11 pages at 375, 768 and 1440: 0 findings, 187 pictures
   measured. Its reds on the same mirror: an em dash planted in the page and its React payload, exit 1; card
   pictures forced to `object-fit: fill`, 7 STRETCHED, exit 1. (A dash planted in the HTML only was erased by
   hydration and read clean: the plant must reach what the page renders, not only the file.)
4. Lighthouse: `lighthouse/summary.json` (version `80dbf91f`, same code for the pages read).
