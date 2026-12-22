## Context

CloudRescue AI backend APIs exist.

Now build a professional frontend dashboard for the multi-cloud DR platform.

Architecture:

```text
User
 ↓
Frontend Dashboard
 ↓
FastAPI Backend APIs
 ↓
Agent Orchestrator
 ↓
Recovery Plan
 ↓
Frontend Display
```

## Goal

Create a clean, modern dashboard that can:

```text
Start a cloud DR investigation
Show cloud health summary
Show live-style investigation progress
Display affected provider and services
Display root cause
Display RTO/RPO estimates
Display risk score
Display recovery plan
Ask for human approval
Show incident history
Show audit logs
```

## Tech Stack

```text
Next.js
TypeScript
Tailwind CSS
Axios
React Query
Lucide Icons
```

## Pages

Create these pages:

```text
/
Dashboard home

/incidents
Incident history

/incidents/[id]
Incident detail and recovery plan

/backups
Backup explorer placeholder

/settings
Cloud connection settings placeholder
```

## Home Dashboard UI

Show:

```text
CloudRescue AI

Multi-Cloud Disaster Recovery Command Center

Cards:
- AWS Health
- Azure Health
- GCP Health
- Kubernetes Health
- Open Incidents
- DR Readiness Score

Button:
[ Start DR Investigation ]
```

## Start Investigation Form

Fields:

```text
Incident Title
Provider: AWS / Azure / GCP / Kubernetes / Multi-Cloud
Environment: dev / staging / production
Affected Services
Severity: low / medium / high / critical
```

On submit:

```text
POST /api/incidents/start
```

## Incident Detail Page

Show:

```text
Incident title
Provider
Affected services
Severity
Status
Investigation timeline
Root cause
Confidence score
RTO estimate
RPO estimate
Risk level
Recommended recovery strategy
Recovery actions
Approval button
Execution result
Validation checklist
```

## Example UI Text

```text
Incident: Primary AWS Region Failure

Status: Recovery Plan Ready

✓ AWS Services Checked
✓ RDS Replica Checked
✓ Route53 Failover Checked
✓ Kubernetes Workloads Checked
✓ Backups Validated
✓ RTO/RPO Calculated

Root Cause:
Primary region application stack is unavailable.

Recommended Strategy:
Warm Standby Failover

RTO Estimate:
10-15 minutes

RPO Estimate:
2 minutes

Risk:
Medium

Approval Required:
Yes

[ Approve Recovery Plan ]
```

## Backup Explorer Page

Show placeholder cards:

```text
AWS RDS Snapshots
Azure SQL Backups
GCP Cloud SQL Backups
Velero Kubernetes Backups
S3 / Blob / GCS Object Backups
```

## Settings Page

Show placeholder cloud connection cards:

```text
AWS Account
Azure Subscription
GCP Project
Kubernetes Cluster
Terraform Workspace
```

Do not collect real secrets in frontend.

## Styling Requirements

Use:

```text
Clean SaaS dashboard style
White/dark neutral background
Cards
Badges
Progress timeline
Status colors
Responsive layout
Professional DevOps/SRE feeling
```

## Constraints

Do NOT put secrets in frontend.

Do NOT implement real auth yet.

Do NOT execute recovery directly from frontend without backend approval endpoint.

Keep code clean and modular.

## Expected Result

User can:

```text
Open dashboard
Start demo DR investigation
View generated recovery plan
Approve recovery placeholder
View incident history
```
