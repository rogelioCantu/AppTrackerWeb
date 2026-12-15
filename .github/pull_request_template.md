## What & why

<!-- What changed, and the problem it solves. Link the ADR if there is one. -->

## How AI was used

- [ ] Planned in Claude Code plan mode (plan stress-tested with `grilling`)
- [ ] Code: written by Claude / written by me (checkpoint #__) / mixed
- [ ] `/code-review` run, findings addressed
- [ ] `/security-review` run (required for auth, tokens, email)

## What I verified by hand

<!-- e.g. ran it locally, read every line of X, tested edge case Y -->

## Checks

- [ ] `pnpm lint && pnpm typecheck && pnpm test` pass
- [ ] `pnpm eval` accuracy (if parser changed): __%
