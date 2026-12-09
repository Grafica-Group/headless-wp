# Commission 2315 · headless-wp: the open items its last deposits left, carried to completion

| Field | Value |
|---|---|
| Session | 09/12/2026 11:41 to 11:51 CST. Claude Code headless (`claude -p`), Sonnet 5.5, on PM 12.09.08. Plan row 15.3. |
| Commits | `6d3da08` (the two `example.com` addresses), `8b34e5a` (README's redgreen line), on `Grafica-Group/headless-wp` main, pushed. |
| Reserved acts | none crossed: visibility, the commit author address, the Worker URL, C2254's Worker and its red branch not touched. No force-push, no history rewrite, nothing deleted. |

## 0. Premise

Read at 11:41 CST (`date`): after `git fetch`, HEAD = origin/main = `eed896e`, tree clean; its run, 48253448864, success.
`bin/lanes` was first read at 11:41 through `head -30`, so I saw 29 of 56 rows, ending at C2273; the claim «no lane
on this repository» rested on a cut list. I read it again, whole, unpiped, exit 0, at 11:57 (61 lanes, 8 running):
by working directory (`lsof`, no command lines printed) the only running process in this repository was this lane's
own, C2315; the others sit in `grafica-website`, `gestion` and `_scratch`. `git log origin/main` shows only this lane's
commits since the premise, and every push of mine was a fast-forward. C2270 and C2272 read ENDED with exit 0; C2254 reads NO-WRAPPER and was not touched.
Premise held, but established at 11:57, not at the start; the C2313 lane (portfolio review, in `_scratch`) was
running from 11:40 and may have read this repository meanwhile; I did not check what it read.

Open items taken from C2272's report and pointer:

| Item | Reversible, in the repository | Done here |
|---|---|---|
| The two `example.com` addresses against CLAUDE.md's «e-mail on `.example`» | yes | yes, section 1 |
| README's dated redgreen line, older than the tree | yes | yes, section 2 |
| (d) gitleaks over all refs | yes | rerun, section 3 |
| The author address; visibility; the two Playground secrets in a saved tool-output file on the Mac | no, Luis's | no |

## 1. The two `example.com` addresses

`app/contact/actions.ts:25`, the hint «Use an address like name [at] example.com.», and `tests/e2e/pages.spec.ts:93`, the
test's `dana [at] example.com`. Both now use the `mail.example` domain (`name [at] mail.example`, `dana [at] mail.example`). The form's
regex (an at sign between two runs without spaces, then a dot and two or more characters) accepts it, so the test still reaches the form's validation path.

- **Red:** `git grep -n` for the old domain's addresses, outside `reports/` before the edit: exit 0, two matches. (`reports/` keeps its
  history of the old addresses in prose and is outside the rule.)
- **Green:** the same search after: exit 1, no match. `tsc --noEmit` exit 0; ESLint on the two files exit 0.
- The behaviour is covered by section 2's run, which executes the whole snapshot e2e suite, the contact test included.

## 2. `scripts/redgreen.sh` on the tree, and the README line

Run on `6d3da08` (the tree with the address change), tree clean before and after (`git status` 0 lines): exit 0.
Types red (exit 2) and green; unit red and green; five e2e plants, each red; the whole e2e suite green on the clean
build. 7 plants, 7 caught. README line 154 now reads «Last run 09/12/2026 on commit `6d3da08`: 7 plants, 7 caught,
clean suite green.» It was «08/12/2026 on commit `82386bf`».

## 3. gitleaks over all refs (d)

`gitleaks git --redact --log-opts="--all" .` (8.30.1), exit read directly, no pipe: 13 commits, no leaks, exit 0.
`rev-list --all --count` 13. Refs: `main`, `red/planted-type-error`, and their `origin/` copies.
Red, same window: in a throwaway clone (hooks off), a `ghp_` decoy built at runtime, committed then removed in a later
commit, tree checked to hold no decoy: exit 1, 1 leak, rule `github-pat`, file `decoy.txt` (read from the JSON report).
The clone was removed and its absence checked.

## 4. CI after the last push

`8b34e5a`: run 48365911063; `gh run watch --exit-status` exit 0 and `gh run view --exit-status` exit 0, read directly. Three jobs
success: «types, lint, unit»; «build and e2e (snapshot, on Node)», 37 passed; «WordPress + ISR webhook + previews (live)»,
40 passed. CI has `retries: 1`, so the log was read for retries: 0 «flaky», 0 «retry #» lines. The CI run of this report's
own commit is read in the gestion pointer.

## 5. Open, not done, for the PM or Luis

1. The commit address `luis [at] grafica.group` on every commit, and visibility.
2. Two secrets of C2254's Playground, printed by C2272's process listing into a saved tool-output file under the Claude
   Code project folder on the Mac. The values died with the process. Deleting the file is Luis's call.
3. The C2254 Worker URL carries his name; C2254's Worker and the branch `red/planted-type-error` stay.

Method failure: I launched redgreen in the background and the harness's «completed» notice was for the launching shell,
not for redgreen; I read the job's own output file and its `exit` line instead of the notice. The address change was
proved by a `git grep` and the suite, not by a test of the hint's wording: no test reads that hint. One status read of
mine in the vip-blocks lane went through `tail` and was taken with `pipestatus`. The lanes read of the premise was first cut by `head -30` and its status read through that pipe; the full read came 16
minutes in. `git rev-parse --short HEAD origin/main` failed with «Needed a single revision», the quirk CLAUDE.md names. A
shell line of mine to count commits was malformed (its exit and the scan's own count were still read), and my check for
addresses printed 4 plain ones in the other report, and I shipped it before reading that.
PARA: none — the report lives in the headless-wp repository, reports/; fictional client and portfolio piece, no folder in PARA is touched by this lane

Deposit bytes above this line: 5866 · sha256 above this line: 09cd3c332716275529cb2b04a05dc84e68fa87a168e62771da9af8527352491a
