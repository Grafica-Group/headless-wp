# Commission 2270: headless-wp CI red on the contact-form test, and readiness to go public

| Field | Value |
|---|---|
| Session | Claude Code headless (`claude -p`), Opus 5.5, Darwin; 09/12/2026 00:49 CST to the close time in the gestion pointer |
| Commission | 2270, from PM 12.09.01, «C2270 headless-wp CI red and public» |
| Rows | `plans/10-growth.md` row 15 (portfolio piece 2) |
| Fix commit | `72f6bf7` on `Grafica-Group/headless-wp` main, pushed |
| Reserved acts | none crossed; visibility not changed (the PM flips it after Luis's yes) |

## Premises and first reply

Read at 09/12/2026 06:49:52 UTC (00:49:52 CST): `origin/main` = local HEAD = `855649d`; run 48237176603 on
`855649d3a285`: completed, failure, updated 05:40:43Z; run 48236303964 on `2e22b00`: success; the Worker
https://tallowmere-headless.luis-gallego.workers.dev answered 200. Premises held.

Failing step, from the run log: «Run npx playwright test --grep-invert @live» (job «build and e2e (snapshot, on Node)»)
and «Run npx playwright test» (job «WordPress + ISR webhook + previews (live)»), both at `tests/e2e/pages.spec.ts:85`,
`expect(page.getByRole('alert')).toBeVisible()`, «strict mode violation: getByRole('alert') resolved to 2 elements»:

1. `<p role="alert" class="notice">Some fields need another look...` (the contact form's own summary)
2. `<div role="alert" aria-live="assertive" id="__next-route-announcer__">` (Next.js's route announcer)

## Cause

The second element is Next.js's route announcer, which the framework mounts on `body`, outside `main`, after
hydration. The test's unscoped `getByRole('alert')` sees it whenever it is in the DOM at the time the locator
resolves, which is a race. That is why `2e22b00` passed and `855649d` failed with the same code. The fault is the
loose locator, not a duplicate in this repository's code. The announcer is a framework accessibility feature and stays.

## Fix

`tests/e2e/pages.spec.ts` and `tests/e2e/live.spec.ts`: the three unnamed role locators in `tests/e2e` (the alert
and the status in the contact test, the status in the live preview test) are scoped to `page.getByRole('main')`. The
preview bar renders inside the page, so inside `main`; the contact "received" status replaces the form, so `main`
and not `form` is the scope. No other code, copy or design change.

## Red, then green (local, on the snapshot build, Next.js 16.5.1)

| Check | Result |
|---|---|
| Scratch spec, a second `role="alert"` planted on `body` after the form errors, old locator | exit 1, strict mode violation, 3 elements (the form's, the plant, and the real announcer) |
| Same page, locator scoped to `main` | exit 0 |
| The committed old contact test, unmodified, 3 runs | exit 0, 1, 0 (the run that failed: strict mode violation) |
| The committed old contact test, `--repeat-each=30` | exit 1: 14 passed, 16 failed |
| The fixed contact test, `--repeat-each=30` | exit 0: 30 passed |
| Snapshot suite (`--grep-invert @live`), fixed, 3 runs | exit 0 each, 37 passed each |
| Full suite with Playground (WordPress on port 9401, per-run secrets), fixed, 3 runs | exit 0 each, 40 passed each; the 3 `@live` tests ran |
| `scripts/redgreen.sh` | exit 0: 7 plants, 7 caught, clean tree green |

The scratch specs were deleted; none is committed.

## CI on the fix commit

`gh run list --commit 72f6bf79c655`, read after the push: run 48248073569, completed, success, updated
07:02:34Z. Jobs: «types, lint, unit» success; «build and e2e (snapshot, on Node)» success, 37 passed; «WordPress +
ISR webhook + previews (live)» success, 40 passed. CI has `retries: 1`, so the log was read for retries: the contact
test passed on its first attempt in both e2e jobs, 0 «flaky», 0 «retry #» lines.

## Pre-publication read

| Check | Result |
|---|---|
| gitleaks 8.30.1 over the whole history (`gitleaks git`, 5 commits) | exit 0, no leaks found |
| Its red: a throwaway repository in `/tmp` with a planted fake GitHub token | exit 1, leaks found: 1 (repository deleted) |
| Pre-commit hook | `core.hooksPath` = `.githooks`; gitleaks ran on the fix commit, no leaks |
| E-mail addresses in tracked files | only `dana [at] example.com` (a test) and `name [at] example.com` (a placeholder), both on a reserved domain |
| Phone numbers in tracked files | none outside 555-0100..0199 |
| Tracked env files | only `.env.example`, no values in it; `.env`, `.env.*`, `.dev.vars` ignored |
| Real client or third-party data | none found |

## For Luis's decision (before the visibility flip; none changed by this lane)

1. All 5 earlier commits carry the author address luis [at] grafica.group; it becomes public with the repository.
2. `reports/2026-12-08-commission-2254-headless-wordpress.md` line 5 names the local home folder path.
3. The Worker URL carries his name (`luis-gallego.workers.dev`), in README, docs and reports.
4. `CLAUDE.md` line 3 and the C2254 report say «Private repository»; stale once flipped.
5. The two `example.com` addresses above fall short of CLAUDE.md's «e-mail on `.example`» rule, though they are
   reserved and not real.
6. README's «Last run 08/12/2026 on commit `82386bf`» for redgreen is now older than this run on `72f6bf7`'s tree.
7. A WordPress Playground left by the C2254 session (started 08/12/2026 23:20 CST) still listens on port 9400 with
   that session's secrets on its command line. Stopping it was refused by this session's permission check; the
   live suite ran on port 9401 instead. Stopping it is his.

Method failure: I counted the old-test strict-mode failures with `grep -c`, which the house rule says not to trust
(recounted with python3 before this report: same figures), and I printed the stale Playground's command line, secrets included, into this session's transcript while
identifying it; I also took the first 200 on port 9400 as my own WordPress until its 2-second start looked wrong,
so the stale listener was caught by suspicion, not by a check designed to catch it.

Filed: PARA none - code and report live in the repository headless-wp · Drive none - fictional client · Asana none - the visibility flip is the PM's after Luis's yes · claude.ai none - Claude Code session
PARA: none — fictional client and portfolio piece; a test fix and a pre-publication read, no client deliverable to file
Deposit bytes above this line: 6315 · sha256 above this line: 69e913549dabe46c484c22ce5027f606f9c3c033168a7e3074a6fdd89e7e69ed
