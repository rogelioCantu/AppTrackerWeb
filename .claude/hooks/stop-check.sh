#!/usr/bin/env bash
# Stop: typecheck + test the packages touched by uncommitted changes.
# Blocks Claude from finishing (exit 2) if they fail.
# Packages with an uncommitted 🧑‍💻 USER-OWNED file are skipped: that's the user's
# in-progress checkpoint work, which Claude must not "fix".
set -u
input=$(cat)
[ "$(echo "$input" | jq -r '.stop_hook_active')" = "true" ] && exit 0
command -v pnpm >/dev/null || { command -v fnm >/dev/null && eval "$(fnm env)" && fnm use --silent-if-unchanged >/dev/null 2>&1; }
[ -d node_modules ] && command -v pnpm >/dev/null || exit 0

# shortcut: word-splits file names, so paths with spaces break; fine while the repo has none.
changed=$({ git diff --name-only HEAD 2>/dev/null; git ls-files --others --exclude-standard; } | sort -u)
[ -z "$changed" ] && exit 0

pkg_of() { case "$1" in apps/*/*|packages/*/*) echo "$1" | cut -d/ -f1-2 ;; esac; }
is_owned() { [ -f "$1" ] && grep -qE '^[[:space:]]*(//|#) 🧑‍💻 USER-OWNED' "$1"; }

owned=""   # packages with in-progress user code
for f in $changed; do
  p=$(pkg_of "$f"); [ -n "$p" ] && is_owned "$f" && owned="$owned $p"
done

targets=""; root=0
for f in $changed; do
  p=$(pkg_of "$f")
  if [ -z "$p" ]; then
    # Root config changes can affect every package.
    case "$f" in package.json|pnpm-lock.yaml|pnpm-workspace.yaml|tsconfig.base.json|turbo.json|eslint.config.js) root=1 ;; esac
  elif ! echo " $owned " | grep -q " $p "; then
    targets="$targets $p"
  fi
done

filters=""
if [ "$root" = 1 ]; then
  for p in $(echo "$owned" | tr ' ' '\n' | sort -u); do filters="$filters --filter=!./$p"; done
else
  for p in $(echo "$targets" | tr ' ' '\n' | sort -u); do filters="$filters --filter=./$p"; done
  [ -z "$filters" ] && exit 0
fi

# shellcheck disable=SC2086
if ! out=$(pnpm exec turbo run typecheck test $filters --output-logs=errors-only 2>&1); then
  echo "$out" | tail -60 >&2
  exit 2
fi
exit 0
