# headless-wp: Tallowmere Kitchens (fictional client), headless WordPress + Next.js

Portfolio piece 2 of Grafica's full stack set (Commission 2254, plan row 15 in gestion). Private repository.

- **Read first:** README.md (architecture, trade-offs, how each check is known to work).
- **Fictional on purpose.** No real brand, person, address or e-mail: phones stay in 555-0100..0199, e-mail on `.example`.
  Pictures are CC0 only, each listed in `wordpress/seed/media/credits.json` and shown at `/credits`.
- **Copy rules** (gestion standard DS35): no em dash, en dash or guillemet anywhere a visitor or a crawler can read.
  `tests/e2e/layout.spec.ts` "DS35" enforces it.
- **WordPress shape stops at `lib/content/normalize.ts`.** A new field: register it in the mu-plugin, read it there.
- **Cache tags are a contract** between `wordpress/mu-plugins/tallowmere-headless.php` (`tallowmere_tags_for`) and
  `lib/content/tags.ts`; `tests/unit/tags.test.ts` fails when they drift.
- **Before claiming green:** `scripts/redgreen.sh` (exit 0), and for WordPress-facing work the live suite with
  Playground running (README, "Run it"). A green without its red does not count.
- **Secrets:** the revalidate and preview secrets are generated per run (`openssl rand -hex 32`) and live only in the
  environment; none is committed and none is set on the Cloudflare preview. `.env*` is ignored.
- **The preview stays noindex** (header, meta, `robots.txt`, `public/_headers`) until Luis says otherwise.
- **Commits:** the pre-commit hook runs gitleaks (`git config core.hooksPath .githooks` once per clone).
