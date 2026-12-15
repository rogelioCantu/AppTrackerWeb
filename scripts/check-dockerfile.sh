#!/usr/bin/env bash
# Acceptance check for Checkpoint 1 (API Dockerfile). Run from the repo root.
set -uo pipefail
IMAGE=apptracker-api:checkpoint
PORT=3998
pass=0; fail=0
ok()  { echo "  ✓ $1"; pass=$((pass+1)); }
bad() { echo "  ✗ $1"; fail=$((fail+1)); }

echo "1. .dockerignore"
if [ -f .dockerignore ] && grep -q node_modules .dockerignore && grep -q '\.env' .dockerignore; then
  ok ".dockerignore exists and excludes node_modules and .env"
else bad ".dockerignore must exist and exclude node_modules and .env files"; fi

echo "2. Multi-stage build"
stages=$(grep -ciE '^FROM ' apps/api/Dockerfile || true)
[ "$stages" -ge 2 ] && ok "$stages stages" || bad "needs at least 2 FROM stages (found $stages)"

echo "3. Image builds"
if docker build -q -f apps/api/Dockerfile -t "$IMAGE" . >/dev/null; then ok "docker build succeeded"
else bad "docker build failed"; echo "$pass passed, $fail failed"; exit 1; fi

echo "4. Runs as non-root"
user=$(docker run --rm --entrypoint sh "$IMAGE" -c 'id -u' 2>/dev/null || echo "?")
[ "$user" != "0" ] && [ "$user" != "?" ] && ok "uid $user" || bad "container runs as root (uid $user)"

echo "5. Image size under 300 MB"
size=$(docker image inspect "$IMAGE" --format '{{.Size}}')
mb=$((size / 1024 / 1024))
[ "$mb" -lt 300 ] && ok "${mb} MB" || bad "${mb} MB is too large: copy only the bundle, not the whole workspace"

echo "6. No secrets or sources in the image"
leaks=$(docker run --rm --entrypoint sh "$IMAGE" -c 'find / -xdev \( -name ".env" -o -name "*.test.ts" -o -name "pnpm-lock.yaml" \) 2>/dev/null' || true)
[ -z "$leaks" ] && ok "no .env, test files or lockfile" || bad "found files that shouldn't ship: $leaks"

echo "7. Serves /api/health"
cid=$(docker run -d --rm -p "$PORT:3000" "$IMAGE")
body=""
for _ in $(seq 1 20); do body=$(curl -s "localhost:$PORT/api/health" || true); [ -n "$body" ] && break; sleep 0.5; done
echo "$body" | grep -q '"status":"ok"' && ok "health check ok" || bad "no healthy response on /api/health (got: ${body:-nothing})"

echo "8. Stops cleanly on SIGTERM"
start=$(date +%s); docker stop -t 10 "$cid" >/dev/null; took=$(( $(date +%s) - start ))
[ "$took" -lt 5 ] && ok "stopped in ${took}s" || bad "took ${took}s to stop: is node PID 1 receiving SIGTERM?"

echo; echo "$pass passed, $fail failed"
[ "$fail" -eq 0 ]
