## Context

We are building **CloudRescue AI**, a multi-cloud disaster recovery multi-agent platform.

The platform investigates failures across:

```text
AWS
Azure
GCP
Kubernetes
Databases
Storage
DNS
Load Balancers
Terraform
Monitoring systems
```

This is an **on-demand disaster recovery investigation and planning system**.

We are **NOT** building a cloud controller, Kubernetes operator, or autonomous production bot.

Architecture:

```text
Frontend Dashboard
        ↓
FastAPI Backend Orchestrator
        ↓
Cloud Investigation Layer
        ↓
Multi-Agent DR Reasoning Layer
        ↓
Recovery Plan + RTO/RPO + Risk Score
        ↓
Human Approval
        ↓
Approved Recovery Execution
        ↓
Validation + Incident Report
        ↓
Frontend Result
```

## Goal

Set up the project foundation.

Create:

```text
FastAPI backend
Next.js frontend
Docker setup
Docker Compose
Environment variables
Basic folder structure
Health endpoint
Placeholder agent modules
Placeholder cloud service modules
Basic README
```

Do **NOT** implement real AWS, Azure, GCP, Kubernetes, Terraform, or AI logic yet.

## Tech Stack

Backend:

```text
FastAPI
Python 3.12+
Uvicorn
Pydantic
Loguru
HTTPX
python-dotenv
SQLAlchemy
PostgreSQL
Redis
```

Frontend:

```text
Next.js
TypeScript
Tailwind CSS
Axios
React Query
Lucide Icons
```

Infrastructure:

```text
Docker
Docker Compose
PostgreSQL
Redis
```

AI Layer Placeholder:

```text
OpenRouter / OpenAI / Claude / DeepSeek
LangGraph or CrewAI later
```

## Project Structure

Create monorepo:

```text
cloudrescue-ai/

├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── agents/
│   │   │   ├── triage_agent.py
│   │   │   ├── aws_dr_agent.py
│   │   │   ├── azure_dr_agent.py
│   │   │   ├── gcp_dr_agent.py
│   │   │   ├── kubernetes_dr_agent.py
│   │   │   ├── database_dr_agent.py
│   │   │   ├── storage_backup_agent.py
│   │   │   ├── dns_failover_agent.py
│   │   │   ├── terraform_drift_agent.py
│   │   │   ├── rto_rpo_risk_agent.py
│   │   │   ├── recovery_planner_agent.py
│   │   │   ├── execution_agent.py
│   │   │   └── validation_agent.py
│   │   ├── cloud/
│   │   │   ├── aws/
│   │   │   ├── azure/
│   │   │   ├── gcp/
│   │   │   ├── kubernetes/
│   │   │   └── terraform/
│   │   ├── db/
│   │   └── main.py
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── services/
│   ├── hooks/
│   ├── types/
│   ├── Dockerfile
│   └── package.json
│
├── docs/
├── prompts/
├── docker-compose.yml
├── .env.example
└── README.md
```

## Backend Requirements

Create FastAPI app.

Add endpoint:

```text
GET /health
```

Response:

```json
{
  "status": "healthy",
  "service": "cloudrescue-ai"
}
```

Add placeholder endpoint:

```text
POST /api/incidents/start
```

Temporary response:

```json
{
  "incident_id": "demo-incident-001",
  "status": "created",
  "message": "Cloud DR investigation placeholder started"
}
```

Enable:

```text
CORS
Logging
Environment loading
Basic error handling
```

## Frontend Requirements

Create minimal homepage.

UI text:

```text
CloudRescue AI

Multi-Cloud Disaster Recovery Multi-Agent Platform

Investigate AWS, Azure, GCP, Kubernetes, databases, storage, DNS, and Terraform failures using AI agents.

[ Start DR Investigation ]

System Status: Ready
```

## Environment Variables

Backend:

```env
APP_NAME=cloudrescue-ai
ENVIRONMENT=development
DATABASE_URL=postgresql://postgres:postgres@db:5432/cloudrescue
REDIS_URL=redis://redis:6379
OPENROUTER_API_KEY=
OPENROUTER_MODEL=
AWS_REGION=
AZURE_SUBSCRIPTION_ID=
GCP_PROJECT_ID=
KUBECONFIG_PATH=
```

Frontend:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

## Docker Requirements

Create Dockerfiles for:

```text
backend
frontend
```

Create docker-compose with:

```text
backend → port 8000
frontend → port 3000
postgres → port 5432
redis → port 6379
```

## Constraints

Do NOT implement:

```text
Real cloud API calls
Real AWS logic
Real Azure logic
Real GCP logic
Real Kubernetes recovery
Real Terraform execution
Real AI reasoning
Real recovery execution
Authentication
Realtime updates
```

Only create the foundation.

Keep everything modular, beginner-friendly, and production-style.

## Expected Result

I should be able to run:

```bash
docker compose up --build
```

Access:

```text
http://localhost:3000
http://localhost:8000/health
```
