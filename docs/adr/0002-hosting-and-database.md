# 0002. Hosting and database: Lambda + Neon

- Status: accepted
- Date: 2026-12-15

## Context

AppTracker has a single user (me) and very low traffic: a few dashboard visits a day, plus a Gmail sync every 30 minutes. It is a portfolio project, so:

- **Cost:** it should run at about $0/month for as long as it stays deployed, not just during a trial period.
- **Resume value:** it should use AWS, Docker, and PostgreSQL in a real deployment.
- **Portability:** it should be easy to move to more "standard" infrastructure later if traffic or requirements grow.

The two choices that drive cost are where the API runs and where Postgres runs. Most AWS services cost money whenever they're running, even with no traffic. A single-user app is idle more than 99% of the time, so that idle cost dominates the bill.

## Decision

- **Compute:** run the API and the sync job on **AWS Lambda**, packaged as a **Docker container image** in ECR. The API is exposed through a **Lambda Function URL**; **EventBridge Scheduler** triggers the sync job.
- **Database:** use **Neon's free tier** (serverless Postgres), hosted in the same AWS region as the Lambdas (`us-east-1`), connected through Neon's pooled endpoint over TLS.

## Options considered

### Compute

**Lambda (container image) + Function URL: chosen**

- Pros:
  - **$0 when idle.** The always-free tier (1M requests and 400K GB-seconds a month) is far more than this app will use.
  - **Function URLs are free**, which removes API Gateway's cost.
  - **Docker still shows up:** the same image runs locally in Docker Compose and in Lambda.
  - **No servers to patch,** and scaling is automatic.
- Cons:
  - **Cold starts:** roughly 300ms–1s added to the first request after an idle period. That's acceptable for a dashboard.
  - **15-minute limit per run.** The initial 90-day Gmail backfill may need batching across several runs.
  - **Long-lived Postgres connections don't suit Lambda.** This requires a pooled endpoint (see the database section).
  - **Function URLs have fewer built-in controls** (no usage plans or WAF unless CloudFront sits in front). Auth is handled in the app via session cookies.

**ECS Fargate + Application Load Balancer**

- Pros:
  - **The "classic" container setup** recruiters recognize.
  - **No cold starts and no time limit.**
  - **Normal long-lived DB connections.**
- Cons:
  - **Always billed, even with no traffic:**

    | Item                               | Approx. cost/month |
    | ---------------------------------- | ------------------ |
    | Smallest task (0.25 vCPU / 0.5 GB) | ~$9                |
    | ALB                                | ~$16+              |
    | Public IPv4 address                | ~$3.60             |
    | **Total**                          | **~$25–30**        |

  - **More infrastructure to manage:** VPC, subnets, security groups, the ALB.

**EC2 t-series instance**

- Pros: cheap, with full control.
- Cons:
  - Not free after the new-account credits run out.
  - I'd have to patch and manage the server myself.
  - Weaker resume signal than serverless or containers.

### Database

**Neon free tier: chosen**

- Pros:
  - **$0 with no expiry.**
  - **Real PostgreSQL**, so Drizzle, migrations, and SQL work unchanged.
  - **Scales to zero when idle,** so idle time doesn't eat the free allowance.
  - **Built-in connection pooler (PgBouncer)**, which suits Lambda.
  - **Database branching,** useful for preview environments later.
- Cons:
  - **A third-party vendor outside AWS:** a second account, and data leaves AWS (it stays in the same region, encrypted in transit).
  - **Free-tier limits** on storage (~0.5 GB) and compute hours. This app stores only extracted fields, so it should stay well within them (check Neon's current limits).
  - **Cold start of a few hundred ms** when the suspended database wakes up. This stacks with Lambda's cold start.
  - **Free-tier backups and point-in-time restore are limited.**

**Amazon RDS for PostgreSQL**

- Pros:
  - **Stays inside AWS:** IAM, VPC security groups, CloudWatch.
  - **Automated backups.**
  - **The strongest "AWS" resume signal.**
- Cons:
  - **No permanent free tier.** New accounts get credits for a few months; after that the smallest instance (db.t4g.micro) plus 20 GB of storage costs **~$15/month**, around the clock.
  - **Must sit inside a VPC.** Reaching it from Lambda then needs either Lambda in the VPC with a NAT gateway (~$32/month, needed to call the Gmail and Claude APIs), or a public RDS endpoint (weaker security).
  - **Needs RDS Proxy for Lambda connection pooling,** which adds more cost.

**Aurora Serverless v2**

- Pros:
  - **Can scale to 0 ACUs** (Aurora's unit of compute capacity) when idle.
  - **AWS-native.**
- Cons:
  - **Same VPC and NAT complications as RDS.**
  - **Storage and I/O still cost money** while idle.
  - **More complex than this project needs.**

## Consequences

- **Expected cost is under $1/month:** ECR image storage (cents) plus Claude Haiku usage. A $5 AWS Budget alarm guards against surprises.
- **No VPC is needed.** Lambda reaches Neon, Gmail, and the Claude API over the public internet with TLS, which keeps the Terraform small.
- **The API is served through the same CloudFront distribution as the web app.** The Function URL is added as a second CloudFront origin for `/api/*`:
  - **Why:** if the browser called the `*.lambda-url.aws` domain directly, the session cookie would be a third-party cookie, which Safari and other browsers increasingly block.
  - **What this gives us:**
    - The cookie can be first-party with `SameSite=Lax`.
    - No CORS configuration is needed.
    - CloudFront's protections (and optionally WAF) sit in front of the API.
  - **Requirements:**
    - Cache nothing on `/api/*`, and forward cookies, the query string, and the `Authorization` header.
    - Lock down direct access to the Function URL with CloudFront Origin Access Control (`AWS_IAM` auth on the URL).
    - If OAC turns out to be a problem, use a secret origin header checked by the API instead.
- **Postgres access must be Lambda-friendly:**
  - Use Neon's **pooled** connection string.
  - Keep a small connection pool (max 1–2) per Lambda instance.
  - Reuse connections across invocations by creating the client outside the handler.
- **The sync job must be resumable** within the 15-minute limit: it stores `last_history_id` and processes in batches.
- **The first request after an idle period is slow** (Lambda plus Neon wake-up). Acceptable for a single user; revisit if it becomes annoying.
- **The decision is reversible:**
  - The database is configured only by `DATABASE_URL`, so moving to RDS means a `pg_dump`/`pg_restore` plus a config change.
  - The API is a normal Fastify app in a Docker image, so it can move to Fargate or App Runner without code changes; only the Lambda adapter entry point is Lambda-specific.
- **Revisit this decision if:** the app gets multiple users, needs consistently low latency, outgrows Neon's free limits, or a job posting I'm targeting specifically wants RDS/VPC experience. At that point, write an ADR that supersedes this one.
