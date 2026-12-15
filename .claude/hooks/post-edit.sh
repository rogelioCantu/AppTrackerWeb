#!/usr/bin/env bash
# PostToolUse: format + lint-fix the file Claude just edited.
# No-op until the monorepo exists (Phase 1).
set -u
file=$(jq -r '.tool_input.file_path // empty')
[ -z "$file" ] && exit 0
command -v pnpm >/dev/null || { command -v fnm >/dev/null && eval "$(fnm env)" && fnm use --silent-if-unchanged >/dev/null 2>&1; }
[ -d node_modules ] && command -v pnpm >/dev/null || exit 0
case "$file" in
  *.ts|*.tsx|*.js|*.mjs|*.json|*.css|*.md) ;;
  *) exit 0 ;;
esac
pnpm exec prettier --write --log-level warn "$file" >/dev/null 2>&1
case "$file" in
  *.ts|*.tsx)
    if ! out=$(pnpm exec eslint --fix "$file" 2>&1); then
      echo "$out" >&2
      exit 2   # feed lint errors back to Claude
    fi ;;
esac
exit 0
