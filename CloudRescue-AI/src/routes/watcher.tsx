import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppShell, SeverityBadge, StatusDot } from "@/components/cloudrescue/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Cloud,
  Radar,
  Cpu,
  Database as DbIcon,
  Network,
  Bell,
  Boxes,
  FunctionSquare,
  HardDrive,
  Gauge,
  Globe2,
  KeyRound,
  Archive,
  Shield,
  ArrowRight,
  RefreshCw,
  Zap,
  Mail,
  ShieldCheck,
  AlertTriangle,
  Workflow,
  Clock,
  Activity,
  ExternalLink,
} from "lucide-react";
import {
  scanAwsFn,
  verifyAwsFn,
  testN8nFn,
  getWatcherDataFn,
  type WatcherSnapshot,
  type WatcherIncident,
  type WatcherAudit,
} from "@/lib/cloudrescue/cloudrescue.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/watcher")({
  head: () => ({
    meta: [
      { title: "AI Watcher Command Center — CloudRescue AI" },
      {
        name: "description",
        content:
          "Live view of the CloudRescue AI background watcher: AWS scans every 5 minutes, anomaly detection, AI root-cause reasoning, and human-approved recovery via n8n and Gmail.",
      },
    ],
  }),
  component: WatcherPage,
});

const READ_ONLY = true;

function fmtTime(iso?: string | null) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function timeAgo(iso?: string | null) {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function WatcherPage() {
  const navigate = useNavigate();
  const [aws, setAws] = useState<{ ok: boolean; region: string; error?: string } | null>(null);
  const [snapshots, setSnapshots] = useState<WatcherSnapshot[]>([]);
  const [incidents, setIncidents] = useState<WatcherIncident[]>([]);
  const [audits, setAudits] = useState<WatcherAudit[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  async function refreshAll() {
    try {
      const data = await getWatcherDataFn();
      setSnapshots(data.snapshots);
      setIncidents(data.incidents);
      setAudits(data.audits);
    } catch (e) {
      console.error("[watcher] refresh failed", (e as Error).message);
    }
  }

  useEffect(() => {
    verifyAwsFn()
      .then(setAws)
      .catch((e) => setAws({ ok: false, region: "?", error: (e as Error).message }));
    refreshAll();
    const t = setInterval(refreshAll, 30_000);
    return () => clearInterval(t);
  }, []);

  const latest = snapshots[0];
  const region = latest?.region ?? aws?.region ?? "—";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const scansToday = snapshots.filter((s) => new Date(s.created_at) >= today).length;

  const nextScanAt = latest ? new Date(new Date(latest.created_at).getTime() + 5 * 60_000) : null;

  const totalIncidents = incidents.length;
  const dedupCount = audits.filter((a) => a.action === "watcher_deduped").length;
  const aiCount = audits.filter((a) => a.action === "plan_ready").length;

  const watcherStatus: "ok" | "warning" | "danger" | "muted" =
    aws?.ok && latest ? "ok" : aws?.ok ? "warning" : "danger";
  const watcherLabel = aws?.ok && latest ? "Running" : aws?.ok ? "Idle" : "Error";

  const anomalies = latest?.anomalies ?? [];
  const criticals = anomalies.filter((a) => a.severity === "critical").length;
  const warnings = anomalies.filter((a) => a.severity !== "critical" && a.severity !== "low").length;

  async function runScan() {
    setBusy("scan");
    try {
      const r = await scanAwsFn();
      toast.success(`Scan complete — ${r.counts.anomalies} anomalies`);
      await refreshAll();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function testWebhook() {
    setBusy("n8n");
    try {
      const r = await testN8nFn();
      if (r.ok) toast.success("Test webhook sent to n8n");
      else toast.error(`n8n: ${r.error ?? "failed"}`);
      await refreshAll();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <AppShell>
      {/* Header */}
      <section className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
            <Radar className="h-3.5 w-3.5" /> Continuous AWS Watcher
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">AI Watcher Command Center</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            The AI Watcher continuously monitors connected AWS infrastructure. It checks AWS
            services, detects anomalies, collects evidence, triggers AI root-cause analysis,
            generates a recovery plan, stores the incident, and sends an n8n Gmail approval request
            before any recovery action is executed.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={refreshAll}>
            <RefreshCw className="mr-1 h-3.5 w-3.5" /> Refresh
          </Button>
          <Button size="sm" onClick={runScan} disabled={busy === "scan"}>
            <Zap className="mr-1 h-3.5 w-3.5" /> {busy === "scan" ? "Scanning…" : "Run scan now"}
          </Button>
          <Button size="sm" variant="outline" onClick={testWebhook} disabled={busy === "n8n"}>
            <Mail className="mr-1 h-3.5 w-3.5" /> Send test webhook
          </Button>
        </div>
      </section>

      {/* 1. Overview */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Watcher status"
          value={watcherLabel}
          tone={watcherStatus}
          sub={`Cloud: ${aws?.ok ? "connected" : aws?.error ?? "unknown"}`}
        />
        <StatCard label="Scan frequency" value="Every 5 min" tone="ok" sub={`Region ${region}`} />
        <StatCard
          label="Last scan"
          value={latest ? timeAgo(latest.created_at) : "no scans yet"}
          tone={latest ? "ok" : "muted"}
          sub={fmtTime(latest?.created_at)}
        />
        <StatCard
          label="Next scan"
          value={nextScanAt ? timeAgo(nextScanAt.toISOString()).replace(" ago", " away") : "—"}
          tone="muted"
          sub={nextScanAt ? fmtTime(nextScanAt.toISOString()) : "waiting on first scan"}
        />
        <StatCard label="Scans today" value={String(scansToday)} tone="ok" sub="pg_cron tick" />
        <StatCard
          label="Incidents detected"
          value={String(totalIncidents)}
          tone={totalIncidents > 0 ? "warning" : "muted"}
          sub="last 10 tracked"
        />
        <StatCard
          label="Duplicates ignored"
          value={String(dedupCount)}
          tone="muted"
          sub="fingerprint match"
        />
        <StatCard
          label="AI investigations"
          value={String(aiCount)}
          tone={aiCount > 0 ? "ok" : "muted"}
          sub="plans generated"
        />
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* 3. Workflow */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Workflow className="h-4 w-4" /> Watcher workflow
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2">
              {WORKFLOW.map((step, i) => (
                <li
                  key={step}
                  className="flex items-center gap-3 rounded-md border border-border/60 bg-muted/20 px-3 py-2 text-sm"
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                    {i + 1}
                  </span>
                  <span className="flex-1">{step}</span>
                  {i < WORKFLOW.length - 1 && (
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/50" />
                  )}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        {/* 5. Latest scan summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Gauge className="h-4 w-4" /> Latest scan summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {!latest && (
              <div className="text-muted-foreground">
                No snapshot yet. Click <b>Run scan now</b> to trigger the watcher.
              </div>
            )}
            {latest && (
              <>
                <SummaryRow k="Scan ID" v={(latest.fingerprint ?? "—").slice(0, 16)} />
                <SummaryRow k="Timestamp" v={fmtTime(latest.created_at)} />
                <SummaryRow k="Region" v={region} />
                <SummaryRow
                  k="Resources checked"
                  v={String(latest.ec2Count + latest.rdsCount + latest.albCount)}
                />
                <SummaryRow k="EC2" v={String(latest.ec2Count)} />
                <SummaryRow k="RDS" v={String(latest.rdsCount)} />
                <SummaryRow k="S3 buckets" v={String(latest.s3Count)} />
                <SummaryRow k="ALB" v={String(latest.albCount)} />
                <SummaryRow k="CloudWatch alarms" v={String(latest.alarmsCount)} />
                <SummaryRow k="Anomalies" v={String(anomalies.length)} />
                <SummaryRow k="Critical" v={String(criticals)} />
                <SummaryRow k="Warnings" v={String(warnings)} />
                <SummaryRow k="AI investigation" v={aiCount > 0 ? "yes" : "no"} />
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 4. AWS services monitored */}
      <section className="mt-8">
        <SectionTitle icon={Cloud} title="AWS services monitored" />
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {SERVICES.map((s) => {
            const live = s.getLive?.(latest);
            const tone: "ok" | "warning" | "danger" | "muted" = live
              ? live.critical > 0
                ? "danger"
                : live.warnings > 0
                  ? "warning"
                  : "ok"
              : "muted";
            return (
              <Card key={s.name}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <s.icon className="h-4 w-4 text-muted-foreground" />
                      <div className="text-sm font-medium">{s.name}</div>
                    </div>
                    <StatusDot tone={tone} />
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">{s.desc}</div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <Meta k="Last checked" v={latest ? timeAgo(latest.created_at) : "pending"} />
                    <Meta k="Resources" v={live ? String(live.count) : "—"} />
                    <Meta k="Warnings" v={live ? String(live.warnings) : "—"} />
                    <Meta k="Critical" v={live ? String(live.critical) : "—"} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1fr]">
        {/* 6. Watcher Timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4" /> Watcher timeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            {audits.length === 0 && (
              <div className="text-sm text-muted-foreground">
                No events yet. Once the watcher tick runs or you launch an investigation, you'll see
                the full lifecycle here.
              </div>
            )}
            <ol className="relative space-y-3 border-l border-border/60 pl-4">
              {audits.map((a) => (
                <li key={a.id} className="relative">
                  <span className="absolute -left-[21px] top-1.5 inline-block h-2 w-2 rounded-full bg-primary" />
                  <div className="text-[13px] font-medium">{prettyAction(a.action)}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {fmtTime(a.created_at)} · {a.actor}
                    {a.incident_id && (
                      <>
                        {" · "}
                        <Link
                          to="/incidents/$id"
                          params={{ id: a.incident_id }}
                          className="underline underline-offset-2 hover:text-foreground"
                        >
                          incident
                        </Link>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        {/* 7 + 8: Detection logic + Dedup */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-4 w-4" /> Incident detection logic
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-1.5 text-sm text-muted-foreground sm:grid-cols-2">
                {DETECTION.map((d) => (
                  <li key={d} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 rounded-full bg-primary" />
                    {d}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Boxes className="h-4 w-4" /> Deduplication
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>
                The watcher uses fingerprints to avoid opening duplicate incidents for the same
                issue. If the same failure is detected repeatedly, it updates/ignores the duplicate
                instead of creating noise.
              </p>
              <div className="rounded-md border border-border/60 bg-muted/20 p-3 font-mono text-[11px] text-foreground">
                fingerprint = sha1(region + sorted(anomaly.service + anomaly.id + severity))
              </div>
              <div className="text-xs">Duplicates suppressed in last 10 events: <b>{dedupCount}</b></div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1fr]">
        {/* 9. AI Investigation */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4" /> AI investigation details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <SummaryRow k="Provider" v="Lovable AI Gateway" />
            <SummaryRow k="Model" v="google/gemini-3-flash" />
            <SummaryRow
              k="Last plan"
              v={
                incidents.find((i) => i.strategy)?.strategy?.slice(0, 80) ??
                "no plan generated yet"
              }
            />
            <SummaryRow
              k="Confidence"
              v={
                incidents.find((i) => i.confidence != null)?.confidence != null
                  ? `${incidents.find((i) => i.confidence != null)!.confidence}%`
                  : "—"
              }
            />
            <SummaryRow k="RTO (last)" v={incidents.find((i) => i.rto)?.rto ?? "—"} />
            <SummaryRow k="RPO (last)" v={incidents.find((i) => i.rpo)?.rpo ?? "—"} />
            <SummaryRow
              k="Risk level"
              v={incidents.find((i) => i.risk_level)?.risk_level ?? "—"}
            />
            <SummaryRow k="Evidence sources" v="EC2, RDS, ALB, CloudWatch" />
          </CardContent>
        </Card>

        {/* 10. Recovery Safety */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4" /> Recovery safety
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <Badge variant={READ_ONLY ? "secondary" : "destructive"}>
                READ_ONLY_MODE = {String(READ_ONLY)}
              </Badge>
              <Badge variant="outline">Human approval required</Badge>
            </div>
            <SummaryRow k="Real AWS actions enabled" v={READ_ONLY ? "no" : "yes"} />
            <SummaryRow k="Actions only logged" v={READ_ONLY ? "yes" : "no"} />
            <SummaryRow
              k="Last approved"
              v={
                audits.find((a) => a.action === "approved")
                  ? fmtTime(audits.find((a) => a.action === "approved")!.created_at)
                  : "—"
              }
            />
            <SummaryRow
              k="Last rejected"
              v={
                audits.find((a) => a.action === "rejected")
                  ? fmtTime(audits.find((a) => a.action === "rejected")!.created_at)
                  : "—"
              }
            />
            <div className="mt-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
              READ_ONLY_MODE=true means approved actions are logged but not executed against AWS.
              Set false only in a safe non-production account after full testing.
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 11. Benefits */}
      <section className="mt-8">
        <SectionTitle icon={ShieldCheck} title="Why this matters" />
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((b) => (
            <Card key={b.title}>
              <CardContent className="p-4">
                <div className="text-sm font-medium">{b.title}</div>
                <div className="mt-1 text-xs text-muted-foreground">{b.desc}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 12 + 13. Navigation & manual actions */}
      <section className="mt-8">
        <SectionTitle icon={ExternalLink} title="Navigation & manual actions" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate({ to: "/" })}>
            Back to dashboard
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate({ to: "/incidents" })}>
            View incidents
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!incidents[0]}
            onClick={() =>
              incidents[0] && navigate({ to: "/incidents/$id", params: { id: incidents[0].id } })
            }
          >
            Latest incident
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate({ to: "/settings" })}>
            Open settings
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate({ to: "/backups" })}>
            Backups
          </Button>
          <Button size="sm" onClick={runScan} disabled={busy === "scan"}>
            <Zap className="mr-1 h-3.5 w-3.5" /> Run manual scan
          </Button>
          <Button size="sm" variant="secondary" onClick={testWebhook} disabled={busy === "n8n"}>
            <Mail className="mr-1 h-3.5 w-3.5" /> Send test webhook
          </Button>
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">
          Secrets (AWS keys, HMAC signing keys, Gmail tokens, n8n URL) are never exposed in the UI —
          only safe metadata such as region, service names, scan status, and timestamps.
        </p>
      </section>
    </AppShell>
  );
}

// ---------- Subcomponents ----------

function SectionTitle({ icon: Icon, title }: { icon: typeof Cloud; title: string }) {
  return (
    <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
      <Icon className="h-3.5 w-3.5" /> {title}
    </div>
  );
}

function StatCard({
  label,
  value,
  tone,
  sub,
}: {
  label: string;
  value: string;
  tone: "ok" | "warning" | "danger" | "muted";
  sub?: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
          <StatusDot tone={tone} />
        </div>
        <div className="mt-2 text-lg font-semibold">{value}</div>
        {sub && <div className="mt-1 truncate text-xs text-muted-foreground">{sub}</div>}
      </CardContent>
    </Card>
  );
}

function SummaryRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/40 py-1.5 last:border-b-0">
      <span className="text-xs text-muted-foreground">{k}</span>
      <span className="text-right text-xs font-medium">{v}</span>
    </div>
  );
}

function Meta({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded bg-muted/30 px-2 py-1">
      <div className="text-muted-foreground">{k}</div>
      <div className="font-medium">{v}</div>
    </div>
  );
}

function prettyAction(a: string) {
  const map: Record<string, string> = {
    plan_ready: "AI recovery plan generated",
    n8n_notified: "n8n webhook sent → Gmail",
    n8n_failed: "n8n webhook failed",
    approved: "Human approved recovery plan",
    rejected: "Human rejected recovery plan",
    watcher_deduped: "Duplicate anomaly ignored",
    scan_completed: "AWS scan completed",
  };
  return map[a] ?? a.replaceAll("_", " ");
}

// ---------- Data ----------

const WORKFLOW = [
  "pg_cron scheduler triggers every 5 minutes",
  "POST /api/public/watcher/tick",
  "AWS health scan (EC2, RDS, ALB, CloudWatch)",
  "Evidence collection into cloud_evidence",
  "Anomaly detection engine",
  "Fingerprint-based deduplication",
  "Incident row created in database",
  "AI root-cause analysis (Gemini via Lovable AI)",
  "Recovery plan generation with RTO/RPO",
  "n8n webhook POST (HMAC signed)",
  "Gmail approval email sent",
  "Human clicks Approve / Reject",
  "READ_ONLY_MODE recovery execution & audit log",
];

const DETECTION = [
  "Stopped EC2 instance in a production ASG",
  "Failed EC2 instance / system status checks",
  "Unhealthy ALB target in a target group",
  "RDS instance not in `available` state",
  "CloudWatch alarm in `ALARM` state",
  "Lambda function elevated error rate",
  "EKS node / pod not ready",
  "Auto Scaling failed activity",
  "Route 53 health check failing",
  "Repeated anomaly fingerprint across scans",
];

const BENEFITS = [
  { title: "Faster MTTD", desc: "Anomalies caught within 5 minutes of surfacing in AWS." },
  { title: "AI-assisted diagnosis", desc: "Gemini reasons over live evidence, not stale runbooks." },
  { title: "Structured plans", desc: "Every incident gets an ordered plan with RTO/RPO + risk." },
  { title: "Human boundary", desc: "Nothing executes without a signed Gmail approval." },
  { title: "Audit trail", desc: "Every scan, plan, and decision is logged in the database." },
  { title: "Deduplication", desc: "Noise suppression via fingerprints keeps signal high." },
  { title: "DR readiness", desc: "Continuous evidence beats quarterly DR drills." },
  { title: "SRE clarity", desc: "One dashboard for scan → reason → approve → recover." },
];

type Snap = WatcherSnapshot | undefined;
type Live = { count: number; warnings: number; critical: number };

function liveFor(
  s: Snap,
  countKey: "ec2Count" | "rdsCount" | "albCount" | "s3Count" | "alarmsCount",
  service: string | string[],
): Live | null {
  if (!s) return null;
  const services = Array.isArray(service) ? service : [service];
  const anoms = (s.anomalies ?? []).filter((a) => services.includes(a.service));
  return {
    count: s[countKey],
    warnings: anoms.filter((a) => a.severity !== "critical").length,
    critical: anoms.filter((a) => a.severity === "critical").length,
  };
}

const SERVICES: Array<{
  name: string;
  desc: string;
  icon: typeof Cpu;
  getLive?: (s: Snap) => Live | null;
}> = [
  { name: "EC2", desc: "Instances, status checks, ASG state", icon: Cpu, getLive: (s) => liveFor(s, "ec2Count", "ec2") },
  { name: "RDS", desc: "DB instance state and read replicas", icon: DbIcon, getLive: (s) => liveFor(s, "rdsCount", "rds") },
  { name: "ALB / Target Groups", desc: "Load balancers and target health", icon: Network, getLive: (s) => liveFor(s, "albCount", "alb") },
  { name: "CloudWatch Alarms", desc: "Metric alarms in ALARM state", icon: Bell, getLive: (s) => liveFor(s, "alarmsCount", "cloudwatch") },
  { name: "EKS", desc: "Kubernetes nodes and pod health", icon: Boxes },
  { name: "Lambda", desc: "Function error rates and throttles", icon: FunctionSquare },
  { name: "S3", desc: "Bucket accessibility and policies", icon: HardDrive, getLive: (s) => liveFor(s, "s3Count", ["s3", "S3"]) },
  { name: "Auto Scaling", desc: "Failed scaling activities", icon: Gauge },
  { name: "Route 53", desc: "DNS health checks", icon: Globe2 },
  { name: "IAM", desc: "Credential rotation & risky policies", icon: KeyRound },
  { name: "AWS Backup", desc: "Recent backup job status", icon: Archive },
  { name: "Security Groups", desc: "Overly permissive rules", icon: Shield },
];
