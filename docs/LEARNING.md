# Learning log

The 🧑‍💻 checkpoints are pieces the user writes by hand; Claude coaches and reviews. Start one with `/checkpoint <id>`, finish with `/checkpoint <id> review`.

| #   | Phase    | Checkpoint                                                                                                         | Status       |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------ | ------------ |
| 0   | Setup    | ADR-0002 "Hosting & database choice" (drafted by Claude, reviewed by you)                                          | done         |
| 1   | Scaffold | Multi-stage API `Dockerfile` (written by Claude at your request; read the comments and answer the questions below) | needs review |
| 2   | Database | Drizzle schema: `applications`, `application_events`, `meetings`                                                   | not started  |
| 3   | Auth     | AES-256-GCM `encrypt` / `decrypt` helpers (Node `crypto`)                                                          | not started  |
| 4a  | Parsing  | Keyword rules classifier + unit tests                                                                              | not started  |
| 4b  | Parsing  | Company/role matching (normalization + fuzzy match)                                                                | not started  |
| 5   | API      | `GET /calendar` route handler + SQL query                                                                          | not started  |
| 6   | Frontend | `StatusBadge` + `ApplicationsTable` components + tests                                                             | not started  |
| 7   | Infra    | Terraform: EventBridge Scheduler + sync Lambda                                                                     | not started  |

## Notes

<!-- After each checkpoint: what you built, what you learned, what you'd do differently. -->

### Checkpoint 0: what I learned

<!-- Draft from Claude; edit it into your own words. -->

- Always-on resources (Fargate, RDS, ALB, NAT) bill every hour whether or not anyone uses the app. Pay-per-use services (Lambda, Neon) bill only when used, so for one user they cost about $0.
- A Lambda function inside a VPC can reach RDS directly. The NAT gateway (~$32/mo) is what it needs to reach the _internet_ (the Gmail and Claude APIs).
- Every Lambda instance opens its own DB connection. A pooler stops those from exhausting Postgres's connection limit, and creating the client outside the handler reuses it across warm invocations.

### Checkpoint 0: explain-it-back questions

1. Why does a single-user app make "cost when idle" the main factor in the hosting decision?
   Because AWS resources remain running even when not in use, causing our free usage to be used even when the app is idle.
2. Why does putting Lambda in a VPC with RDS force us to add a NAT gateway, and what would that cost?
   For a lambda fucntion to hit the RDS traffic must come through a NAT gateway at 32 dollars a month.
3. Why does Lambda need a _pooled_ Postgres connection string, and why create the DB client outside the handler?
   Lambda needs a pooled postgres connection string because it is not suited for long lived connections due to the nature of lambda usage.
4. What would you have to change to move from Neon to RDS? From Lambda to Fargate?
   Neon is real Postgres, so switching would come down to spinning up an RDS and pointing the Lambda function to it over an NAT gateway.

### Checkpoint 1: explain-it-back questions

1. Why copy the `package.json` files and the lockfile before the source code? What happens to build time if you change that order?
2. The runtime image has no `node_modules`. Why does the API still run?
3. What does `--filter @apptracker/api...` install, and what does it skip?
4. Why `CMD ["node", "server.js"]` instead of `CMD pnpm start`? What would `docker stop` do differently?
