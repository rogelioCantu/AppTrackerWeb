# Learning log

The 🧑‍💻 checkpoints are pieces the user writes by hand; Claude coaches and reviews. Start one with `/checkpoint <id>`, finish with `/checkpoint <id> review`.

| # | Phase | Checkpoint | Status |
|---|---|---|---|
| 0 | Setup | Write ADR-0002 "Hosting & database choice" (Neon vs RDS, Lambda vs Fargate) | not started |
| 1 | Scaffold | Multi-stage `Dockerfile` for the API (Lambda container image) | not started |
| 2 | Database | Drizzle schema: `applications`, `application_events`, `meetings` | not started |
| 3 | Auth | AES-256-GCM `encrypt` / `decrypt` helpers (Node `crypto`) | not started |
| 4a | Parsing | Keyword rules classifier + unit tests | not started |
| 4b | Parsing | Company/role matching (normalization + fuzzy match) | not started |
| 5 | API | `GET /calendar` route handler + SQL query | not started |
| 6 | Frontend | `StatusBadge` + `ApplicationsTable` components + tests | not started |
| 7 | Infra | Terraform: EventBridge Scheduler + sync Lambda | not started |

## Notes
<!-- After each checkpoint: what you built, what you learned, what you'd do differently. -->
