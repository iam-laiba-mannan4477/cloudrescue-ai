import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, SeverityBadge } from "@/components/cloudrescue/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, CircleDot, ShieldAlert, Mail } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import type {
  IncidentRow,
  InvestigationStepRow,
  RecoveryActionRow,
  EvidenceRow,
} from "@/lib/cloudrescue/types";

export const Route = createFileRoute("/incidents/$id")({
  component: IncidentDetail,
});

function IncidentDetail() {
  const { id } = useParams({ from: "/incidents/$id" });
  const [incident, setIncident] = useState<IncidentRow | null>(null);
  const [steps, setSteps] = useState<InvestigationStepRow[]>([]);
  const [actions, setActions] = useState<RecoveryActionRow[]>([]);
  const [evidence, setEvidence] = useState<EvidenceRow[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const [{ data: inc }, { data: stp }, { data: act }, { data: ev }] = await Promise.all([
        supabase.from("incidents").select("*").eq("id", id).maybeSingle(),
        supabase
          .from("investigation_steps")
          .select("*")
          .eq("incident_id", id)
          .order("started_at"),
        supabase
          .from("recovery_actions")
          .select("*")
          .eq("incident_id", id)
          .order("ord"),
        supabase
          .from("cloud_evidence")
          .select("*")
          .eq("incident_id", id),
      ]);
      if (cancelled) return;
      setIncident((inc ?? null) as IncidentRow | null);
      setSteps((stp ?? []) as InvestigationStepRow[]);
      setActions((act ?? []) as RecoveryActionRow[]);
      setEvidence((ev ?? []) as EvidenceRow[]);
    }
    load();
    const t = setInterval(load, 5000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [id]);

  if (!incident) {
    return (
      <AppShell>
        <Card>
          <CardContent className="p-8 text-sm text-muted-foreground">
            Loading… or incident not found.{" "}
            <Link to="/incidents" className="underline">
              Back to list
            </Link>
            .
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-2 text-xs text-muted-foreground">
        <Link to="/incidents" className="hover:underline">
          Incidents
        </Link>{" "}
        · {incident.id}
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{incident.title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="uppercase">{incident.provider}</span>
            <span>·</span>
            <span>{incident.environment}</span>
            <span>·</span>
            <SeverityBadge value={incident.severity} />
            <span>·</span>
            <span>source: {incident.source}</span>
          </div>
        </div>
        <StatusPill status={incident.status} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-6">
          <Timeline steps={steps} />
          <EvidenceCard evidence={evidence} />
        </div>
        <div className="space-y-6">
          <RootCausePanel incident={incident} />
          <RecoveryPlanPanel incident={incident} actions={actions} />
        </div>
      </div>
    </AppShell>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    investigating: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    plan_ready: "bg-sky-500/15 text-sky-400 border-sky-500/30",
    awaiting_approval: "bg-violet-500/15 text-violet-400 border-violet-500/30",
    approved: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    rejected: "bg-red-500/15 text-red-400 border-red-500/30",
    executing: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    validating: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
    resolved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    failed: "bg-red-500/15 text-red-400 border-red-500/30",
  };
  return (
    <span
      className={cn(
        "rounded-md border px-2.5 py-1 text-xs font-medium uppercase tracking-wide",
        map[status] ?? "border-border bg-muted text-muted-foreground",
      )}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

function Timeline({ steps }: { steps: InvestigationStepRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Agent timeline</CardTitle>
      </CardHeader>
      <CardContent>
        {steps.length === 0 ? (
          <div className="text-sm text-muted-foreground">No agent activity yet.</div>
        ) : (
          <ol className="relative space-y-4 border-l border-border pl-6">
            {steps.map((s) => (
              <li key={s.id} className="relative">
                <span className="absolute -left-[31px] top-1 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-background">
                  {s.status === "completed" ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <CircleDot className="h-3 w-3 text-muted-foreground" />
                  )}
                </span>
                <div className="text-sm font-medium">{s.label}</div>
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  {s.agent} · {s.status}
                </div>
                {s.findings && s.findings.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                    {s.findings.map((f, i) => (
                      <li key={i}>• {f}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

function EvidenceCard({ evidence }: { evidence: EvidenceRow[] }) {
  if (evidence.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">AWS evidence</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-xs">
        {evidence.map((e) => (
          <div key={e.id} className="rounded-md border border-border p-2">
            <div className="flex items-center justify-between">
              <div className="font-medium uppercase text-foreground">
                {e.provider} · {e.service}
              </div>
              <span className="text-muted-foreground">{e.summary}</span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function RootCausePanel({ incident }: { incident: IncidentRow }) {
  const ready = incident.root_cause != null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Root cause & risk</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!ready ? (
          <div className="text-sm text-muted-foreground">
            AI agent is reasoning over evidence…
          </div>
        ) : (
          <>
            <p className="text-sm">{incident.root_cause}</p>
            <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <Stat label="Confidence" value={`${incident.confidence ?? "?"}%`} />
              <Stat label="RTO" value={incident.rto ?? "—"} />
              <Stat label="RPO" value={incident.rpo ?? "—"} />
              <Stat
                label="Risk"
                value={`${incident.risk_score ?? "?"} (${incident.risk_level ?? "?"})`}
              />
            </div>
            {incident.strategy && (
              <div className="rounded-md border border-border bg-muted/30 p-3 text-xs">
                <div className="font-medium uppercase tracking-wider text-muted-foreground">
                  Recommended strategy
                </div>
                <div className="mt-1 text-sm">{incident.strategy}</div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-background p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm font-semibold">{value}</div>
    </div>
  );
}

function RecoveryPlanPanel({
  incident,
  actions,
}: {
  incident: IncidentRow;
  actions: RecoveryActionRow[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldAlert className="h-4 w-4 text-amber-400" />
          Recovery plan · human approval required
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {actions.length === 0 ? (
          <div className="text-sm text-muted-foreground">
            Waiting for AI agent to produce a plan…
          </div>
        ) : (
          <ol className="space-y-2">
            {actions.map((a, i) => (
              <li key={a.id} className="rounded-md border border-border bg-background p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-medium">
                    {i + 1}. {a.title}
                  </div>
                  <div className="flex items-center gap-2">
                    <RiskBadge value={a.risk} />
                    {a.executed_at && (
                      <span className="text-[10px] uppercase tracking-wide text-emerald-400">
                        executed
                      </span>
                    )}
                  </div>
                </div>
                <pre className="mt-2 overflow-x-auto rounded bg-muted/40 p-2 text-[11px] text-muted-foreground">
                  {a.command}
                </pre>
                {a.execution_output && (
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    → {a.execution_output}
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
        <div className="rounded-md border border-violet-500/30 bg-violet-500/10 p-3 text-xs text-violet-200">
          <div className="flex items-center gap-2 font-medium">
            <Mail className="h-3.5 w-3.5" /> Approval flow
          </div>
          <p className="mt-1">
            When the plan is ready the orchestrator POSTs it to your n8n webhook (signed by{" "}
            <code>N8N_HMAC_SECRET</code>). Your n8n workflow forwards the JSON to a Gmail node
            containing two buttons — <b>Approve</b> and <b>Reject</b> — that link back to{" "}
            <code>/api/public/incidents/{incident.id}/decision</code> with single-use HMAC tokens.
          </p>
          <p className="mt-1">
            On approve, each action is logged with{" "}
            <code>[READ_ONLY_MODE] would run …</code>. Set{" "}
            <code>READ_ONLY_MODE=false</code> in secrets to enable real execution (not recommended
            until you have tested the flow end-to-end).
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function RiskBadge({ value }: { value: "low" | "medium" | "high" }) {
  const map = {
    low: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    medium: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    high: "bg-red-500/15 text-red-400 border-red-500/30",
  } as const;
  return (
    <span
      className={cn(
        "rounded-md border px-1.5 py-0.5 text-[10px] uppercase tracking-wide",
        map[value],
      )}
    >
      {value} risk
    </span>
  );
}
