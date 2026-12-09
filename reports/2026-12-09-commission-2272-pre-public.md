# Commission 2272: headless-wp, the items before it goes public, settled

| Field | Value |
|---|---|
| Session | Claude Code headless (`claude -p`), Opus 5.5, Darwin; 09/12/2026 01:16 to 01:36 CST |
| Commission | 2272, from PM 12.09.02, «C2272 headless-wp pre-public» |
| Rows | `plans/10-growth.md` row 15 (portfolio piece 2) |
| Commits | `0afd4da` (items a and b), `0baf0ab` (axe test timeout), then this report; all on `Grafica-Group/headless-wp` main, pushed |
| Reserved acts | none crossed; visibility, the commit author address and the Worker URL not touched; no force-push, no history rewrite, no branch deleted |

## Premise and first reply

Read at 09/12/2026 07:16:20 UTC (01:16 CST): HEAD = `origin/main` = `cbcde19` after a fetch; no `claude -p` process
for Commission 2270 in the process list (the lanes running were 2244, 2266 and this one). Premise held.

## (a) Local home path in the C2254 report

`reports/2026-12-08-commission-2254-headless-wordpress.md` line 5 read «`$HOME` /Users/luisgallego»; it now reads
«working directory `.` (the repository root)». `git grep -n "/Users/"` over the tracked tree: exit 1, no match. The
report was resealed with gestion's `bin/seal` (exit 0, seal-check GREEN; its stamp «22:28 to 23:35 CST» kept).
The old path stays in history at `855649d`; the commission forbids a rewrite.

The gestion pointer `inbox/2026-12-08-commission-2254-headless-wordpress.md` pins this report's figures. Red first:
`bin/pointer-check` on it after the edit, exit 1, «BYTES disagree: declared 7318, on disk 7335» and «SHA256
disagrees». Its two rows changed, 7318 to 7335 and `ab437709...` to `f9436ac6...`; resealed; `bin/pointer-check` exit 0.
The PM's running file of 08/12 also names 7318 and `ab437709...` as verified then; it is a dated record and was left.

## (b) CLAUDE.md line 3

«Private repository.» cut; the line now ends «(Commission 2254, plan row 15 in gestion).». `git grep -i "private
repository" -- CLAUDE.md`: exit 1. The C2254 report's line 8 («private, created by this session») is history and
outside (b); left.

## (c) The stale Playground on port 9400

Identified before stopping, secrets redacted from every printed command line:
- pid 97093, `wp-playground-cli server --port 9400 --php 8.3 --wp 7.2 --workers 1`, mounts from this repository; its
  cwd is the repository root. Parent 97079 (`npm exec @wp-playground/cli@3.1.68`), grandparent 97073
  (`node scripts/wp-up.mjs`, cwd the repository root, PPID 1: orphaned, its session gone).
- What makes it C2254's and not only this repository's: 97073 started 08/12/2026 23:20:30 CST, inside C2254's
  22:28 to 23:35 window and before C2270 began at 00:49; and the CLI 3.1.68, PHP 8.3 and WordPress 7.2 on its command
  line are the versions C2254's report pins. cwd and command line alone prove the repository, not the lane.

SIGTERM to 97093, 97079 and 97073: kill exit 0. Three seconds later `ps -o pid= -p 97093,97079,97073` exit 1 (none
left) and `lsof -iTCP:9400 -sTCP:LISTEN` exit 1 (nothing listening). The two secrets it held WERE printed by this
session: its very first process listing (a `ps | grep` for «playground», to check the premise) wrote both command
lines in full into the session's persisted tool output under the Claude Code project folder on the Mac; a python3
count, printing no value, found each secret there twice. The file was left; deleting it is Luis's call. The values
were per-run and stopped working with the process.

## (d) gitleaks over all refs

gitleaks 8.30.1. Refs: `main`, `red/planted-type-error`, and their `origin/` copies. `git rev-list --all --count` 8.
`gitleaks git --redact --log-opts="--all" .` after the push of `0afd4da`: 8 commits scanned, no leaks, exit 0 (read
unpiped). Rerun after `cc4f9e8`: 10 commits scanned, `rev-list --all --count` 10, no leaks, exit 0 (unpiped). No `.gitleaks.toml` or `.gitleaksignore` in the repository, so nothing is allow-listed.

Red: a throwaway clone (`git clone --no-local` of the local path, origin the local path, nothing pushed); a
`ghp_`-shaped decoy built at runtime, committed on a new branch `side/decoy` from `origin/red/planted-type-error`, not
reachable from main (`merge-base --is-ancestor` exit 1). The same command: 9 commits scanned, exit 1, rule
`github-pat`, file `decoy.txt`, on the decoy commit. So the scan reads refs main does not reach. The clone was removed.
The pre-commit hook (`core.hooksPath` `.githooks`) ran on each commit of this session: no leaks.

## A red this session did not plan: CI on `0afd4da`

Run 48251072372 on `0afd4da` (docs only): failure, watch exit 1. One test, «WCAG 2.2 AA: axe finds no violation on any
page», hit the 30 s default timeout, 33.1 s and 32.7 s on retry; no violation was reported. Over the 8 latest CI runs
the same test took 18.0 to 33.7 s and had timed out before, on `855649d`. It loads 24 pages with an axe pass each.

Fix `0baf0ab`: `test.setTimeout(90_000)` on that test alone. Ruled out: rerunning until green (hides the margin); a
global timeout (loosens every test). `scripts/redgreen.sh` exit 0 before the commit, its planted contrast fault
caught by this test («RED ok e2e: muted text under 4.5:1»), so the longer timeout does not swallow a violation.
Run 48251925164 on `0baf0ab`: success, watch exit 0, all three jobs; the axe test 23.9 s and 23.8 s, no retry.
The CI run of this report's own commit is read in the gestion pointer.

## Left for Luis, as the commission says

The commit author address (luis [at] grafica.group on every commit) and his name in the Worker URL; visibility.
Also from C2270's list and not in this commission: the two `example.com` addresses and README's dated redgreen line
(now older than this session's run on `0afd4da`'s tree plus the test fix).

Method failure: my first command, a broad `ps | grep` to check the premise, printed the stale Playground's two
secrets into the session's saved output, and the first seal of this report said no secret was printed; the reviewer
caught it, not I. Identifying the Playground, I printed parent 97079's command line cut only at 200 columns; its
secrets sat past the cut by luck, not by design. I read the first all-refs gitleaks status through a pipe
(`pipestatus`) against the house rule, then reran it unpiped. My first search for files pinning the C2254 report
looked for its inner seal figures, not its whole-file figures, and would have missed the gestion pointer. I pushed
a docs commit without checking the suite's timing margin, so CI went red on a test this session did not touch.

Filed: PARA none - code and report live in the repository headless-wp · Drive none - fictional client · Asana none - the visibility flip is the PM's after Luis's yes · claude.ai none - Claude Code session
PARA: none — fictional client and portfolio piece; repository hygiene before publication, no client deliverable to file

Deposit bytes above this line: 6895 · sha256 above this line: 9adfd38c21ac0f3b846b732c0fb425d5c8c41b3ac188b760b7515964d6803793
