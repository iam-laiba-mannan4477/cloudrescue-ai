## Context

We already created the base project foundation for **CloudRescue AI**.

Now build the **FastAPI backend orchestration layer**.

This backend controls the disaster recovery workflow.

Architecture:

```text
Frontend
   ↓
FastAPI Backend
   ↓
Incident Orchestrator
   ↓
Investigation Agents
   ↓
AI Reasoning Layer
   ↓
Recovery Planner
   ↓
Approval Workflow
   ↓
Execution + Validation
```

## Goal

Implement backend APIs and orchestration logic for cloud DR investigations.

Create:

```text
Incident creation
Incident status tracking
Agent workflow orchestration
Structured investigation result
Recovery plan generation placeholder
Approval workflow placeholder
Incident history storage
Audit log placeholder
```

## Backend API Endpoints

Create these endpoints:

```text
GET /health

POST /api/incidents/start
GET /api/incidents
GET /api/incidents/{incident_id}
POST /api/incidents/{incident_id}/approve
POST /api/incidents/{incident_id}/execute
GET /api/incidents/{incident_id}/timeline
GET /api/dr/readiness
```

## Incident Start Request

```json
{
  "title": "Primary AWS application outage",
  "provider": "aws",
  "environment": "production",
  "affected_services": ["EKS", "RDS", "ALB", "Route53"],
  "severity": "critical"
}
```

## Incident Start Response

```json
{
  "incident_id": "inc_12345",
  "status": "investigating",
  "message": "Cloud DR investigation started"
}
```

## Agent Orchestration Flow

Implement placeholder orchestration:

```text
1. Create incident record
2. Run Incident Triage Agent
3. Run Provider Agent
   - AWS DR Agent
   - Azure DR Agent
   - GCP DR Agent
4. Run Kubernetes DR Agent if Kubernetes is affected
5. Run Database DR Agent
6. Run Storage Backup Agent
7. Run DNS Failover Agent
8. Run Terraform Drift Agent
9. Run RTO/RPO Risk Agent
10. Run Recovery Planner Agent
11. Save recovery plan
12. Return result to frontend
```

## Backend Models

Create Pydantic schemas:

```text
IncidentCreate
IncidentResponse
IncidentDetail
InvestigationStep
CloudEvidence
RecoveryPlan
RecoveryAction
ApprovalRequest
ExecutionResult
DRReadinessScore
```

## Example Recovery Plan Response

```json
{
  "incident_id": "inc_12345",
  "status": "plan_ready",
  "root_cause": "Primary AWS region application stack is unavailable",
  "confidence_score": 92,
  "rto_estimate": "10-15 minutes",
  "rpo_estimate": "2 minutes",
  "risk_level": "medium",
  "recommended_strategy": "warm_standby_failover",
  "recommended_actions": [
    "Scale standby EKS node group",
    "Promote RDS read replica",
    "Update application DB endpoint",
    "Switch Route53 DNS record",
    "Run smoke tests"
  ],
  "approval_required": true
}
```

## Database Tables

Create SQLAlchemy models:

```text
incidents
- id
- title
- provider
- environment
- severity
- status
- root_cause
- confidence_score
- recommended_strategy
- rto_estimate
- rpo_estimate
- created_at
- resolved_at

investigation_steps
- id
- incident_id
- step_name
- status
- output
- started_at
- completed_at

cloud_evidence
- id
- incident_id
- provider
- service
- evidence_type
- raw_output
- summary
- timestamp

recovery_actions
- id
- incident_id
- action_type
- command
- risk_level
- approval_status
- executed_at
- execution_output

audit_logs
- id
- incident_id
- actor
- action
- command
- result
- timestamp
```

## Agent Placeholder Behavior

Each agent should return structured demo data.

Example:

```python
class AWSDRAgent:
    def investigate(self, incident):
        return {
            "agent": "aws_dr_agent",
            "status": "completed",
            "findings": [
                "ALB targets unhealthy",
                "RDS replica available",
                "Route53 failover record configured"
            ]
        }
```

## Constraints

Do NOT call real cloud APIs yet.

Do NOT execute real recovery commands.

Do NOT implement frontend here.

Do NOT add complicated auth yet.

Focus only on clean backend design and orchestration.

## Expected Result

Running backend should allow:

```bash
curl http://localhost:8000/health
```

And:

```bash
curl -X POST http://localhost:8000/api/incidents/start \
  -H "Content-Type: application/json" \
  -d '{"title":"AWS outage","provider":"aws","environment":"production","affected_services":["EKS","RDS"],"severity":"critical"}'
```

Should return a structured DR investigation and recovery plan.
