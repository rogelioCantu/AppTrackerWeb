#!/usr/bin/env bash
# Stop: typecheck + test packages affected by uncommitted changes.
# Blocks Claude from finishing (exit 2) if they fail. No-op until Phase 1.
set -u
input=$(cat)
[ "$(echo "$input" | jq -r '.stop_hook_active')" = "true" ] && exit 0
command -v pnpm >/dev/null || { command -v fnm >/dev/null && eval "$(fnm env)" && fnm use --silent-if-unchanged >/dev/null 2>&1; }
[ -d node_modules ] && command -v pnpm >/dev/null || exit 0
git diff --quiet HEAD -- 2>/dev/null && [ -z "$(git ls-files --others --exclude-standard)" ] && exit 0
if ! out=$(pnpm exec turbo run typecheck test --affected --output-logs=errors-only 2>&1); then
  echo "$out" | tail -60 >&2
  exit 2
fi
exit 0
