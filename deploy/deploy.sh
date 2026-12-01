#!/usr/bin/env bash
set -euo pipefail
APP=/var/www/edmovinn-new
SHA="${1:?Expected tested commit SHA}"
[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || exit 2
cd "$APP"
exec 9>.git/edmovinn-website-deploy.lock
flock -w 600 9
git fetch origin main
[[ "$(git rev-parse origin/main)" == "$SHA" ]] || { echo 'Commit superseded; no release made.'; exit 1; }
[[ "$(git branch --show-current)" == main ]]
git diff --quiet
git diff --cached --quiet
git merge-base --is-ancestor HEAD "$SHA"
export NVM_DIR="$HOME/.nvm"
set +u
source "$NVM_DIR/nvm.sh"
nvm use 22.23.1
set -u
mkdir -p "$HOME/.cache" "$APP/.releases"
BUILD=$(mktemp -d "$HOME/.cache/edmovinn-website-build.XXXXXX")
BACKUP="$APP/.releases/$(date -u +%Y%m%dT%H%M%SZ)-$(git rev-parse --short HEAD)"
switched=0
preview_pid=''
cleanup() {
  status=$?
  trap - EXIT
  if [[ -n "$preview_pid" ]]; then kill "$preview_pid" 2>/dev/null || true; fi
  if [[ "$status" != 0 && "$switched" == 1 ]]; then
    echo 'Restoring previous website output'
    mv "$APP/.output" "$BACKUP.failed" || true
    mv "$BACKUP" "$APP/.output"
    pm2 startOrReload "$APP/deploy/ecosystem.config.cjs" --only edmovinn-website --update-env
    pm2 save
  fi
  case "$BUILD" in "$HOME"/.cache/edmovinn-website-build.*) rm -rf -- "$BUILD";; esac
  exit "$status"
}
trap cleanup EXIT
git archive "$SHA" | tar -x -C "$BUILD"
(
  cd "$BUILD"
  # The host's global Bun predates text lockfiles. Use a pinned build tool
  # without changing the runtime used by other applications.
  npm exec --yes --package=bun@1.4.5 -- bun install --frozen-lockfile
  node node_modules/typescript/bin/tsc --noEmit
  npm run test
  NITRO_PRESET=node-server npm run build
)
test -f "$BUILD/.output/server/index.mjs"
HOST=127.0.0.1 PORT=8018 NITRO_HOST=127.0.0.1 NITRO_PORT=8018 node "$BUILD/.output/server/index.mjs" > "$BUILD/preview.log" 2>&1 &
preview_pid=$!
ready=0
for attempt in {1..30}; do
  if curl --fail --silent --max-time 3 http://127.0.0.1:8018/auth > /dev/null; then ready=1; break; fi
  sleep 1
done
[[ "$ready" == 1 ]]
node "$BUILD/deploy/check-release.mjs" http://127.0.0.1:8018
kill "$preview_pid"
wait "$preview_pid" 2>/dev/null || true
preview_pid=''
git merge --ff-only "$SHA"
mv "$APP/.output" "$BACKUP"
switched=1
mv "$BUILD/.output" "$APP/.output"
pm2 startOrReload "$APP/deploy/ecosystem.config.cjs" --only edmovinn-website --update-env
ready=0
for attempt in {1..30}; do
  if curl --fail --silent --max-time 3 http://127.0.0.1:8000/auth > /dev/null; then ready=1; break; fi
  sleep 1
done
[[ "$ready" == 1 ]]
node "$APP/deploy/check-release.mjs" https://edmovinn.com
pm2 save
switched=0
printf 'Deployed website %s. Previous output: %s\n' "$SHA" "$BACKUP"
