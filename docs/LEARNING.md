# Learning log

The 🧑‍💻 checkpoints are pieces the user writes by hand; Claude coaches and reviews. Start one with `/checkpoint <id>`, finish with `/checkpoint <id> review`.

| # | Phase | Checkpoint | Status |
|---|---|---|---|
| 0 | Setup | ADR-0002 "Hosting & database choice": drafted by Claude at your request; review it and answer the questions below | needs review |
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

### Checkpoint 0: explain-it-back questions
1. Why does a single-user app make "cost when idle" the main factor in the hosting decision?
2. Why does putting Lambda in a VPC with RDS force us to add a NAT gateway, and what would that cost?
3. Why does Lambda need a *pooled* Postgres connection string, and why create the DB client outside the handler?
4. What would you have to change to move from Neon to RDS? From Lambda to Fargate?
