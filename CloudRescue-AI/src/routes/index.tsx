import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, SeverityBadge, StatusDot } from "@/components/cloudrescue/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Activity, AlertTriangle, ShieldCheck, Workflow, Cloud, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  verifyAwsFn,
  scanAwsFn,
  startInvestigationFn,
  getReadinessFn,
} from "@/lib/cloudrescue/cloudrescue.functions";
import type { IncidentRow } from "@/lib/cloudrescue/types";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CloudRescue AI — Multi-Cloud Disaster Recovery" },
      {
        name: "description",
        content:
          "Continuously watches your AWS account, opens incidents on failures, and sends AI-generated recovery plans to Gmail via n8n for human approval.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <AppShell>
      <Hero />
      <HealthGrid />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <StartInvestigation />
        <RecentIncidents />
      </div>
    </AppShell>
  );
}

function Hero() {
  return (
    <section>
      <h1 className="text-2xl font-semibold tracking-tight">DR Command Center</h1>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        A background watcher scans your connected AWS account every 5 minutes. When something is failing,
        the AI agent opens an incident, reasons over the evidence, and emails a recovery plan via n8n →
        Gmail for human approval before anything runs. Open the{" "}
        <a href="/watcher" className="text-primary underline underline-offset-2">AI Watcher Command Center</a>{" "}
        for live scan status, workflow, and audit timeline.
      </p>
    </section>
  );
}

function HealthGrid() {
  const [readiness, setReadiness] = useState<{
    openIncidents: number;
    readiness: number;
    lastScanAt: string | null;
  } | null>(null);
  const [aws, setAws] = useState<{ ok: boolean; region: string; error?: string } | null>(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    getReadinessFn().then(setReadiness).catch(() => undefined);
    verifyAwsFn().then(setAws).catch((e) => setAws({ ok: false, region: "?", error: e.message }));
  }, []);

  async function scanNow() {
    setScanning(true);
    try {
      const r = await scanAwsFn();
      toast.success(
        `Scanned ${r.counts.ec2} EC2 · ${r.counts.rds} RDS · ${r.counts.alb} ALB · ${r.counts.anomalies} anomalies`,
      );
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">AWS</div>
            <StatusDot tone={aws?.ok ? "ok" : aws ? "danger" : "muted"} />
          </div>
          <div className="mt-2 text-lg font-semibold">
            {aws ? (aws.ok ? "Connected" : "Disconnected") : "Checking…"}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {aws?.ok ? `region ${aws.region}` : aws?.error ?? "verifying credentials"}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Watcher</div>
            <StatusDot tone="ok" />
          </div>
          <div className="mt-2 text-lg font-semibold">Every 5 min</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {readiness?.lastScanAt
              ? `last scan ${new Date(readiness.lastScanAt).toLocaleTimeString()}`
              : "no scans yet"}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex items-center gap-4 p-4">
          <div className="rounded-md bg-destructive/15 p-3 text-destructive">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Open Incidents
            </div>
            <div className="text-2xl font-semibold">{readiness?.openIncidents ?? "—"}</div>
          </div>
          <Workflow className="h-5 w-5 text-muted-foreground" />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex items-center gap-4 p-4">
          <div className="rounded-md bg-emerald-500/15 p-3 text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              DR Readiness
            </div>
            <div className="text-2xl font-semibold">{readiness?.readiness ?? "—"} / 100</div>
          </div>
          <Button size="sm" variant="secondary" onClick={scanNow} disabled={scanning}>
            <Zap className="mr-1 h-3.5 w-3.5" /> {scanning ? "Scanning…" : "Scan now"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function StartInvestigation() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("Manual AWS investigation");
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    try {
      const res = await startInvestigationFn({ data: { title } });
      toast.success("Investigation complete — plan sent to n8n");
      navigate({ to: "/incidents/$id", params: { id: res.incident_id } });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Activity className="h-4 w-4" /> Run an investigation now
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="title">Title (optional)</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Cloud className="h-3.5 w-3.5" /> What happens
          </div>
          <ol className="ml-4 mt-2 list-decimal space-y-1">
            <li>Live AWS scan: EC2, RDS, ALB target health, CloudWatch alarms.</li>
            <li>AI agent (Gemini via Lovable AI Gateway) reasons over the evidence.</li>
            <li>Recovery plan stored in DB and POSTed to your n8n webhook.</li>
            <li>n8n sends Gmail with Approve / Reject buttons signed by HMAC.</li>
            <li>On Approve, actions run in <code>READ_ONLY_MODE</code> (logged, not executed).</li>
          </ol>
        </div>
        <Button className="w-full" onClick={start} disabled={busy}>
          {busy ? "Investigating…" : "Launch investigation"}
        </Button>
      </CardContent>
    </Card>
  );
}

function RecentIncidents() {
  const [list, setList] = useState<IncidentRow[]>([]);
  useEffect(() => {
    supabase
      .from("incidents")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(6)
      .then(({ data }) => setList((data ?? []) as IncidentRow[]));
  }, []);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Recent incidents</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {list.length === 0 && (
          <div className="text-sm text-muted-foreground">
            No incidents yet. The watcher will open one automatically when AWS reports a failure.
          </div>
        )}
        {list.map((i) => (
          <a
            key={i.id}
            href={`/incidents/${i.id}`}
            className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm hover:bg-accent"
          >
            <div className="min-w-0">
              <div className="truncate font-medium">{i.title}</div>
              <div className="text-xs text-muted-foreground">
                {i.provider.toUpperCase()} · {i.environment} · {i.status} · {i.source}
              </div>
            </div>
            <SeverityBadge value={i.severity} />
          </a>
        ))}
      </CardContent>
    </Card>
  );
}
