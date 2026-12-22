// Shared types for CloudRescue AI

export type IncidentStatus =
  | "investigating"
  | "plan_ready"
  | "awaiting_approval"
  | "approved"
  | "rejected"
  | "executing"
  | "validating"
  | "resolved"
  | "failed";

export interface IncidentRow {
  id: string;
  title: string;
  provider: string;
  environment: string;
  severity: string;
  status: IncidentStatus;
  affected_services: string[];
  root_cause: string | null;
  confidence: number | null;
  rto: string | null;
  rpo: string | null;
  risk_level: string | null;
  risk_score: number | null;
  strategy: string | null;
  source: string;
  created_at: string;
  resolved_at: string | null;
}

export interface InvestigationStepRow {
  id: string;
  incident_id: string;
  agent: string;
  label: string;
  status: string;
  findings: string[];
  started_at: string;
  completed_at: string | null;
}

export interface RecoveryActionRow {
  id: string;
  incident_id: string;
  ord: number;
  title: string;
  command: string;
  risk: "low" | "medium" | "high";
  approval_status: string;
  executed_at: string | null;
  execution_output: string | null;
}

export interface EvidenceRow {
  id: string;
  incident_id: string;
  provider: string;
  service: string;
  evidence: unknown;
  summary: string | null;
  created_at: string;
}
