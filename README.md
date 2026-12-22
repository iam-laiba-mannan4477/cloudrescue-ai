# CloudRescue AI

**A disaster-recovery co-pilot for AWS that thinks before it acts.**

Outages drag on because investigating, deciding and recovering all take time. CloudRescue AI watches a connected AWS account, collects evidence when something breaks, and writes a structured recovery plan. Nothing changes in production without a human: every plan goes out for approval, and every decision is signed and written to an audit trail.

> Built and maintained by [Laiba Mannan](https://www.linkedin.com/in/laiba-mannan-704892352). Currently validated in `READ_ONLY_MODE` against real AWS failure scenarios.

---

## How it works

```text
pg_cron (every 5 min)
      │
      ▼
AI Watcher ──► scans AWS: EC2 · EKS · RDS · ALB · CloudWatch · S3 · Route 53
      │
      ▼
Incident detected ──► evidence collected (duplicates suppressed)
      │
      ▼
Gemini 3 Flash reasons over the evidence
      │   root cause · confidence · risk · RTO / RPO · recovery steps
      ▼
n8n workflow ──► Gmail approval request (HMAC-signed webhook)
      │
      ▼
Human clicks APPROVE or REJECT
      │
      ▼
Decision verified (HMAC-SHA256) ──► recorded in the audit log
```

## Features

- **AI Watcher:** a Supabase `pg_cron` job calls the watcher every 5 minutes to scan the connected AWS account.
- **Evidence collection** from 7 AWS services through the AWS SDK v3.
- **AI recovery plan** with root cause, confidence score, risk level, RTO and RPO estimates and step-by-step actions.
- **Human approval boundary:** plans are sent through n8n to Gmail, and nothing runs without an explicit APPROVE.
- **Tamper-evident decisions:** approval links and webhooks are signed with HMAC-SHA256 and every decision is stored in an audit trail.
- **Safety first:** `READ_ONLY_MODE` keeps the system collecting evidence only.
- **Dashboard:** DR Command Center, live incident feed, watcher timeline, incident detail, backups and settings pages.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | TanStack Start, React 19, TanStack Router + Query, Tailwind CSS, Radix UI, Recharts |
| Backend | TanStack Start server functions, Zod |
| Data | Supabase (Postgres, row-level security, `pg_cron`) |
| AI | Gemini 3 Flash via an OpenAI-compatible AI gateway (Vercel AI SDK) |
| Cloud | AWS SDK v3 (EC2, EKS, RDS, ELBv2, CloudWatch, S3, Route 53) |
| Automation | n8n, Gmail |
| Security | HMAC-SHA256 signing, audit logs, read-only mode |

## Project structure

```text
CloudRescue-AI/
├── src/
│   ├── routes/              # Dashboard pages + public API routes (watcher tick, approvals)
│   └── lib/cloudrescue/     # aws, orchestrator, reason (AI), n8n, ai-gateway
├── supabase/migrations/     # Tables, RLS policies, pg_cron watcher schedule
└── CloudRescue-AI/
    ├── n8n/                 # cloudrescue-approval-workflow.json
    └── prompts/             # Design prompts used while building
```

## Run it locally

```bash
cd CloudRescue-AI
bun install        # or: npm install
bun run dev        # or: npm run dev
```

Create a `.env` file (never commit it) with:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_PROJECT_ID=
AWS_REGION=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
LOVABLE_API_KEY=          # AI gateway key
N8N_WEBHOOK_URL=
N8N_HMAC_SECRET=
APPROVAL_HMAC_SECRET=
APP_BASE_URL=http://localhost:3000
READ_ONLY_MODE=true
```

Then:
1. Apply the migrations in `supabase/migrations/` to your Supabase project.
2. Import `CloudRescue-AI/n8n/cloudrescue-approval-workflow.json` into n8n and set `N8N_HMAC_SECRET` there.
3. Use an AWS IAM user with **read-only** permissions.

## Safety rules

- Never act on production without human approval.
- Keep `READ_ONLY_MODE=true` while testing.
- Use least-privilege, read-only AWS credentials.
- Never send credentials or secret values to the AI model.
- Sign every approval and keep every decision in the audit log.

## Roadmap

- Approved, step-by-step recovery execution with dry-run first
- Post-recovery validation and incident reports
- Measured detection and recovery times (MTTD / MTTR)
- Azure and GCP evidence collectors
