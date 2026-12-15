# AppTracker

A web dashboard that connects to a user's Gmail, finds job-application emails, and tracks each application's date applied, status updates, and scheduled interviews (with a calendar view).
It is a portfolio project: correctness, clarity, and a clean history matter more than speed.

## Stack

- Monorepo: pnpm workspaces + Turborepo; TypeScript strict; Node 24 LTS
- `apps/web`: React + Vite, TanStack Query, React Router, Tailwind + shadcn/ui, FullCalendar
- `apps/api`: Fastify + Zod; runs locally as a server and on AWS Lambda via `@fastify/aws-lambda` (API handler + scheduled sync handler)
- `packages/db`: Drizzle ORM + migrations (PostgreSQL 17 locally, Neon in prod)
- `packages/parser`: keyword rules classifier + Claude extraction (`claude-haiku-5-5`, structured outputs) + eval fixtures
- `packages/shared`: Zod schemas and DTO types shared by web and API
- `infra/terraform`: S3 + CloudFront, ECR, Lambda (container) + Function URL, EventBridge Scheduler, SSM, GitHub OIDC
- Tests: Vitest, React Testing Library, Testcontainers, Playwright

## Commands

- `pnpm dev`: run web and API locally (`docker compose up -d db` first)
- `pnpm lint` / `pnpm typecheck` / `pnpm test`
- `pnpm build`: web via Vite; API bundled to one file (`apps/api/dist/server.js`) via esbuild
- `pnpm format`: Prettier
- `pnpm db:generate`: create a SQL migration from schema changes in `packages/db/src/schema/` (commit it; never `drizzle-kit push` to a real DB)
- `pnpm db:migrate` / `pnpm db:seed` / `pnpm db:studio`: run against `DATABASE_URL` from `.env`
- `pnpm --filter <pkg> test:checkpoint`: run the tests for an in-progress 🧑‍💻 checkpoint
- Later phases: `pnpm eval`
- Node is managed by fnm: `.nvmrc` pins 24. In a shell without fnm setup, run `eval "$(fnm env)" && fnm use` first.
- TypeScript is pinned to 6.0.x because typescript-eslint does not support TypeScript 7 yet.
- Workspace packages export their TypeScript source directly (no build step); tsx, Vite, Vitest and esbuild compile them.

## Architecture rules

- `apps/web` never talks to the database or to Gmail directly; it only calls the API.
- Validate every external input with Zod: HTTP bodies and params, Gmail payloads, and LLM output.
- No `any` and no non-null `!` without a comment explaining why it's safe.
- Parser logic (`packages/parser`) is pure: no DB access and no network calls except through an injected client. That keeps it unit-testable.
- Sync is idempotent: keyed on Gmail message ID via `processed_messages`.
- Times are stored as `timestamptz` in UTC; convert to the user's timezone only in the UI.
- Keep it simple: no new dependency or abstraction without a reason stated in the PR (or an ADR if it's architectural).

## Security rules

- Never log OAuth tokens, email bodies, or API keys. Log Gmail message IDs only.
- Store only extracted fields, never full email bodies.
- Refresh tokens are encrypted at rest (AES-256-GCM); the key comes from env/SSM.
- Secrets come only from env (local `.env`, never committed) or SSM Parameter Store (prod).
- Run `/security-review` on any change touching auth, tokens, sessions, or email handling.

## Testing

- Write tests first for new behavior. Unit tests sit next to the code (`*.test.ts`); DB integration tests use Testcontainers (Docker must be running) via `useTestDb()` in `packages/db/src/test/db.ts`. Each test creates its own user instead of truncating tables.
- Tests for an open 🧑‍💻 checkpoint are named `*.checkpoint.test.ts`. They are excluded from `pnpm test`, `tsc` and CI until the checkpoint passes; then rename them to `*.test.ts`.
- Parser changes (prompt, model, rules) require running `pnpm eval` and putting the accuracy in the PR description.

## Workflow

1. Plan mode for every feature, then stress-test the plan with the `grilling` skill.
2. Record architectural decisions as ADRs in `docs/adr/` (`domain-modeling` skill); keep `docs/GLOSSARY.md` current.
3. Work on a branch: `feat/…`, `fix/…`, `chore/…`. Use Conventional Commits.
4. Before a PR: `/code-review`, then `/security-review` if relevant, then `/simplify`.
5. End of each phase: `improve-codebase-architecture` / `codebase-design` skills and `/ponytail-audit`.
6. The user merges PRs. Claude never merges and never pushes to `main`.

## Learning rule (important)

The user is learning while building. Code marked `// 🧑‍💻 USER-OWNED` (or files listed as checkpoints in `docs/LEARNING.md`) **must not be implemented by Claude**.
For those, Claude:

- writes the stub/signature and failing tests,
- explains the concepts and gives hints, but not the solution,
- reviews the user's code when asked, pointing out issues and asking questions rather than rewriting it.

Use the `/checkpoint` command to start one.
