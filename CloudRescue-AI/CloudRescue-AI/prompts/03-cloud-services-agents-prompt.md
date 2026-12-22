## Context

CloudRescue AI backend orchestration already exists.

Now implement the **cloud service investigation agents**.

These agents collect evidence from different providers and services.

Architecture:

```text
Incident Orchestrator
        ↓
Cloud Investigation Layer
        ↓
AWS Agent | Azure Agent | GCP Agent | Kubernetes Agent
        ↓
Database Agent | Storage Agent | DNS Agent | Terraform Agent
        ↓
Structured Evidence
        ↓
Recovery Planner Agent
```

## Goal

Build modular cloud investigation services.

Create agents for:

```text
AWS
Azure
GCP
Kubernetes
Databases
Storage
DNS / Traffic
Terraform
RTO/RPO Risk
Recovery Planning
```

## Important Safety Rule

By default, all agents must run in:

```text
READ_ONLY_MODE=true
```

Agents should collect evidence only.

No production-changing action should run automatically.

## AWS DR Agent

Create:

```text
backend/app/agents/aws_dr_agent.py
backend/app/cloud/aws/aws_client.py
```

Responsibilities:

```text
Check EC2 instance status
Check EKS cluster status
Check RDS instance status
Check RDS snapshots
Check RDS replicas
Check S3 bucket replication
Check ALB target health
Check Route53 records
Check CloudWatch alarms
Check IAM permission errors
```

Use boto3 structure, but allow mock mode.

Environment variable:

```env
AWS_MOCK_MODE=true
```

If mock mode is true, return demo data.

Example findings:

```json
{
  "provider": "aws",
  "services_checked": ["EKS", "RDS", "ALB", "Route53", "S3"],
  "findings": [
    "ALB target group has 0 healthy targets",
    "RDS read replica is available",
    "RDS replica lag is 2 minutes",
    "Route53 failover record exists",
    "S3 backup bucket is reachable"
  ],
  "risk": "medium"
}
```

## Azure DR Agent

Create:

```text
backend/app/agents/azure_dr_agent.py
backend/app/cloud/azure/azure_client.py
```

Responsibilities:

```text
Check Azure VM health
Check AKS cluster status
Check Azure SQL status
Check Azure SQL failover group
Check Blob storage availability
Check Azure DNS records
Check Azure Load Balancer health
Check Azure Monitor alerts
Check Key Vault availability
```

Environment variable:

```env
AZURE_MOCK_MODE=true
```

Return demo evidence if mock mode is true.

## GCP DR Agent

Create:

```text
backend/app/agents/gcp_dr_agent.py
backend/app/cloud/gcp/gcp_client.py
```

Responsibilities:

```text
Check Compute Engine status
Check GKE cluster status
Check Cloud SQL status
Check Cloud SQL backups
Check Cloud SQL replicas
Check GCS bucket availability
Check Cloud DNS records
Check Cloud Load Balancer health
Check Cloud Monitoring alerts
Check IAM permission errors
```

Environment variable:

```env
GCP_MOCK_MODE=true
```

Return demo evidence if mock mode is true.

## Kubernetes DR Agent

Create:

```text
backend/app/agents/kubernetes_dr_agent.py
backend/app/cloud/kubernetes/k8s_client.py
```

Responsibilities:

```text
Check pods
Check deployments
Check services
Check ingress
Check PVCs
Check events
Check namespace status
Check Velero backups
Check ArgoCD app status
```

Commands to support later:

```bash
kubectl get pods -A
kubectl get deploy -A
kubectl get events -A --sort-by=.lastTimestamp
kubectl get pvc -A
velero backup get
argocd app list
```

Mock findings:

```json
{
  "provider": "kubernetes",
  "findings": [
    "payment-api pod is CrashLoopBackOff",
    "DATABASE_URL secret missing",
    "Velero backup available from 2 hours ago",
    "ArgoCD previous revision is healthy"
  ]
}
```

## Database Recovery Agent

Create:

```text
backend/app/agents/database_dr_agent.py
```

Responsibilities:

```text
Check database availability
Check backup age
Check snapshot status
Check replica status
Check replication lag
Check recent schema changes
Recommend PITR, snapshot restore, or replica promotion
```

Supported database types:

```text
AWS RDS
Azure SQL
Google Cloud SQL
PostgreSQL
MySQL
MongoDB
Redis
```

## Storage Backup Agent

Create:

```text
backend/app/agents/storage_backup_agent.py
```

Responsibilities:

```text
Check S3 / Blob / GCS availability
Check versioning
Check replication
Check latest backup time
Check encryption
Check lifecycle policy
Check backup integrity
```

## DNS Failover Agent

Create:

```text
backend/app/agents/dns_failover_agent.py
```

Responsibilities:

```text
Check Route53
Check Azure DNS
Check Cloud DNS
Check Cloudflare placeholder
Check TTL
Check failover records
Check weighted routing
Check load balancer health
Recommend DNS switch if needed
```

## Terraform Drift Agent

Create:

```text
backend/app/agents/terraform_drift_agent.py
```

Responsibilities:

```text
Check Terraform state availability
Detect drift placeholder
Detect recent bad apply placeholder
Compare desired vs actual placeholder
Recommend rollback or fix PR
```

Commands to support later:

```bash
terraform plan
terraform state list
terraform show
```

Do not run real terraform apply.

## RTO/RPO Risk Agent

Create:

```text
backend/app/agents/rto_rpo_risk_agent.py
```

Responsibilities:

```text
Estimate recovery time
Estimate data loss risk
Analyze backup age
Analyze replica lag
Analyze DNS TTL
Analyze service criticality
Return risk score
```

Example output:

```json
{
  "rto_estimate": "10-15 minutes",
  "rpo_estimate": "2 minutes",
  "risk_level": "medium",
  "risk_score": 68,
  "reason": "Database replica is healthy but DNS TTL is 300 seconds"
}
```

## Recovery Planner Agent

Create:

```text
backend/app/agents/recovery_planner_agent.py
```

Responsibilities:

```text
Choose safest recovery strategy
Use evidence from all agents
Generate recovery steps
Generate approval requirement
Generate validation checklist
```

Supported strategies:

```text
backup_and_restore
pilot_light
warm_standby
active_active
database_replica_promotion
dns_failover
kubernetes_restore
terraform_rollback
application_rollback
manual_fix
```

Example output:

```json
{
  "recommended_strategy": "warm_standby",
  "reason": "Primary region is unavailable, standby region is healthy, and replica lag is acceptable.",
  "actions": [
    "Scale standby application infrastructure",
    "Promote database replica",
    "Switch DNS to standby load balancer",
    "Run smoke tests"
  ],
  "approval_required": true
}
```

## Constraints

Keep agents modular.

Every agent must return structured JSON.

Every agent must support mock mode.

No destructive action.

No secret values should be returned.

Do not send credentials to LLM.

## Expected Result

The orchestrator can call all agents and receive structured evidence for recovery planning.
