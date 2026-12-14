#!/usr/bin/env bash
# Daily loop: pull TCGCSV -> build -> checks -> commit data -> deploy -> verify live.
# Deploys ONLY if scripts/check.mjs passes. Safe to re-run; it skips when TCGCSV hasn't updated.
# Usage: bash scripts/daily.sh [--no-deploy] [--force]
#   --no-deploy  pull, build and check only (no git push, no deploy)
#   --force      rebuild and deploy even if TCGCSV data is unchanged
# Env: CF_TOKEN_FILE (default /workspace/thetoolsweep-private/cloudflare-api.token), needs Cloudflare Pages:Edit.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p business/logs
LOG="business/logs/daily-$(date +%F).log"
exec > >(tee -a "$LOG") 2>&1
echo "=== daily run $(date '+%F %T %Z') ==="
exec 9>/tmp/holdorsell-daily.lock
flock -n 9 || { echo "Another run is in progress; exiting."; exit 0; }

DEPLOY=1; FORCE=0
for a in "$@"; do case "$a" in --no-deploy) DEPLOY=0;; --force) FORCE=1;; esac; done
PROJECT=holdorsell
ACCOUNT_ID=e10aadbfeb32dde42f8943da15d59408
SITE=https://holdorsell.pages.dev
TOKEN_FILE="${CF_TOKEN_FILE:-/workspace/thetoolsweep-private/cloudflare-api.token}"

# Reinstall packages if they're missing (e.g. after the box was replaced).
if [[ ! -x node_modules/.bin/astro ]]; then
  echo "node_modules missing; running npm ci."
  npm ci --no-audit --no-fund >/tmp/holdorsell-npm.log 2>&1 || { tail -40 /tmp/holdorsell-npm.log; echo "NPM INSTALL FAILED: not deploying."; exit 1; }
fi

before=$(node -e "try{console.log(require('./data/meta.json').lastUpdated)}catch{console.log('')}")
node scripts/pull.mjs
after=$(node -e "console.log(require('./data/meta.json').lastUpdated)")
if [[ "$before" == "$after" && $FORCE -eq 0 ]]; then
  echo "No new TCGCSV data since $after. Nothing to build or deploy."
  exit 0
fi

npm run build --silent >/tmp/holdorsell-build.log 2>&1 || { tail -40 /tmp/holdorsell-build.log; echo "BUILD FAILED: not deploying."; exit 1; }
if ! node scripts/check.mjs; then
  echo "CHECKS FAILED: not deploying. Data files are left uncommitted for inspection."
  exit 1
fi
[[ $DEPLOY -eq 1 ]] || { echo "--no-deploy: stopping after checks."; exit 0; }

DATA_DATE=$(node -e "console.log(require('./data/meta.json').dataDate)")
git add data
if ! git diff --cached --quiet; then git commit -q -m "data: TCGCSV snapshot $DATA_DATE"; fi
git push -q origin main || echo "WARN: git push failed (deploy continues; data is committed locally)."

[[ -r "$TOKEN_FILE" ]] || { echo "No Cloudflare token at $TOKEN_FILE: not deploying."; exit 1; }
CLOUDFLARE_API_TOKEN="$(tr -d '\n\r ' < "$TOKEN_FILE")" CLOUDFLARE_ACCOUNT_ID="$ACCOUNT_ID" \
  npx wrangler pages deploy dist --project-name "$PROJECT" --branch main --commit-dirty=true

# IndexNow ping (Bing etc.): submit all sitemap URLs. Best effort only; never fails the daily run.
( INDEXNOW_KEY=3cbf7449ec627478f016db9662366516
  urls=$(grep -o '<loc>[^<]*</loc>' dist/sitemap-0.xml | sed 's/<\/*loc>//g' | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>console.log(JSON.stringify(d.trim().split(/\n/))))")
  icode=$(curl -s -m 20 -o /dev/null -w '%{http_code}' -X POST https://api.indexnow.org/indexnow -H 'Content-Type: application/json; charset=utf-8' \
    -d "{\"host\":\"holdorsell.pages.dev\",\"key\":\"$INDEXNOW_KEY\",\"keyLocation\":\"$SITE/$INDEXNOW_KEY.txt\",\"urlList\":$urls}")
  echo "IndexNow ping: HTTP $icode" ) || true

# Verify the live site serves today's data.
want=$(node -e "console.log(new Date('$DATA_DATE'+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}))")
for i in 1 2 3 4 5 6; do
  code=$(curl -s -o /tmp/holdorsell-live.html -w '%{http_code}' "$SITE/?v=$(date +%s)")
  if [[ "$code" == 200 ]] && grep -q "$want" /tmp/holdorsell-live.html; then echo "LIVE OK: $SITE shows data for $want"; exit 0; fi
  sleep 10
done
echo "LIVE CHECK FAILED: $SITE returned $code or lacks '$want'."
exit 1
