#!/usr/bin/env bash
# Red/green: every check is shown failing on a planted fault, then passing on the clean tree, in one run.
# A green counts only if a red was provoked on purpose in the same run.
#
#   scripts/redgreen.sh            all stages (about 4 minutes; leaves no planted file behind, even on Ctrl-C)
#
# Stages and their plants:
#   types   a string assigned to a number                          -> tsc must exit non-zero
#   unit    WordPress sends a tag the front end does not accept     -> vitest must exit non-zero
#   e2e     one build carrying five faults, each aimed at one check:
#           a route that should not exist answers 200               -> "a made-up route answers 404"
#           the two-word-title fix undone                           -> "no layout fault at 1440px"
#           muted text lightened below 4.5:1                        -> "WCAG 2.2 AA"
#           an em dash in the CMS export                            -> "DS35"
#           the build marked indexable                              -> "every page ... noindex" on /about
# Each red is a specific test failing, read from Playwright's JSON report, not "something failed".
set -uo pipefail
cd "$(dirname "$0")/.."

BACKUP=$(mktemp -d)
PLANTED_ROUTE=app/this-route-does-not-exist
FILES=(lib/site.ts app/globals.css content/snapshot.json wordpress/mu-plugins/tallowmere-headless.php)
for f in "${FILES[@]}"; do mkdir -p "$BACKUP/$(dirname "$f")"; cp "$f" "$BACKUP/$f"; done

restore() {
  for f in "${FILES[@]}"; do cp "$BACKUP/$f" "$f"; done
  rm -rf "$PLANTED_ROUTE" lib/planted-type-error.ts
  pkill -f "next start -p 3100" 2>/dev/null || true
}
trap restore EXIT INT TERM

fails=0
red()   { if [ "$2" -ne 0 ]; then echo "RED   ok   $1 (exit $2)"; else echo "RED   MISS $1 (exit 0: the check did not catch its plant)"; fails=$((fails+1)); fi; }
green() { if [ "$2" -eq 0 ]; then echo "GREEN ok   $1"; else echo "GREEN FAIL $1 (exit $2)"; fails=$((fails+1)); fi; }

# ---- types
echo "const planted: number = 'not a number'; export default planted;" > lib/planted-type-error.ts
npx tsc --noEmit > /dev/null 2>&1; red "types: tsc on a planted type error" $?
rm lib/planted-type-error.ts
npx tsc --noEmit > /dev/null 2>&1; green "types: tsc on the clean tree" $?

# ---- unit
sed -i.bak "s/case 'menu_item': return \['wp', 'menu', 'home', 'search'\];/case 'menu_item': return ['wp', 'menu', 'home', 'search', 'gallery'];/" wordpress/mu-plugins/tallowmere-headless.php && rm -f wordpress/mu-plugins/tallowmere-headless.php.bak
grep -q "'gallery'" wordpress/mu-plugins/tallowmere-headless.php || { echo "plant not applied: unit"; exit 2; }
npx vitest run > /dev/null 2>&1; red "unit: a webhook tag the front end refuses" $?
cp "$BACKUP/wordpress/mu-plugins/tallowmere-headless.php" wordpress/mu-plugins/tallowmere-headless.php
npx vitest run > /dev/null 2>&1; green "unit: vitest on the clean tree" $?

# ---- e2e, one planted build
mkdir -p "$PLANTED_ROUTE" && printf 'export default function P() {\n  return <h1>Planted</h1>;\n}\n' > "$PLANTED_ROUTE/page.tsx"
python3 - <<'PY'
import json, re
p = 'lib/site.ts'; s = open(p).read()
s2 = s.replace("  if (text.trim().split(/\\s+/).length < 3) return text;\n", "")
assert s2 != s, 'noOrphan guard not found'; open(p, 'w').write(s2)
p = 'app/globals.css'; s = open(p).read()
s2 = s.replace('--ink-2: #4b4038;', '--ink-2: #a89a8d;')
assert s2 != s, 'ink-2 not found'; open(p, 'w').write(s2)
p = 'content/snapshot.json'; d = json.load(open(p))
for page in d['pages']:
    if page['slug'] == 'about': page['meta']['tm_lede'] += ' One oven — then four.'
json.dump(d, open(p, 'w'), indent=1); open(p, 'a').write('\n')
PY
SITE_INDEXABLE=true npm run build > .tmp/redgreen-build.log 2>&1 || { echo "planted build failed; see .tmp/redgreen-build.log"; exit 2; }
(npx next start -p 3100 > .tmp/redgreen-next.log 2>&1 &) ; npx --yes wait-on@8 -t 60000 http://127.0.0.1:3100/ > /dev/null
check() { # $1 label, $2 grep for the test title
  BASE_URL=http://127.0.0.1:3100 PLAYWRIGHT_JSON_OUTPUT_NAME=.tmp/rg.json npx playwright test --grep-invert @live -g "$2" --reporter=json > /dev/null 2>&1
  local code=$?
  local n; n=$(python3 -c "import json;d=json.load(open('.tmp/rg.json'));print(d['stats']['unexpected']+d['stats']['expected'])")
  [ "$n" -gt 0 ] || { echo "RED   MISS $1 (no test matched \"$2\")"; fails=$((fails+1)); return; }
  red "$1" $code
}
check "e2e: a route that should not exist" "a made-up route answers 404"
check "e2e: a clipped two-word title" "no layout fault at 1440px"
check "e2e: muted text under 4.5:1" "WCAG 2.2 AA"
check "e2e: an em dash in CMS content" "DS35"
check "e2e: an indexable build" "/about answers 200"
pkill -f "next start -p 3100"
restore
trap - EXIT INT TERM

# ---- e2e, clean build
npm run build > .tmp/redgreen-build.log 2>&1 || { echo "clean build failed"; exit 2; }
(npx next start -p 3100 > .tmp/redgreen-next.log 2>&1 &) ; npx --yes wait-on@8 -t 60000 http://127.0.0.1:3100/ > /dev/null
BASE_URL=http://127.0.0.1:3100 npx playwright test --grep-invert @live --reporter=dot > .tmp/redgreen-e2e.log 2>&1; green "e2e: the whole suite on the clean build" $?
pkill -f "next start -p 3100"

echo
if [ "$fails" -eq 0 ]; then echo "redgreen: every check failed on its plant and passed clean"; else echo "redgreen: $fails problem(s)"; fi
exit "$fails"
