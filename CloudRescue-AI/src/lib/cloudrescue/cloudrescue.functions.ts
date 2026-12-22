import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type WatcherSnapshot = {
  id: string;
  created_at: string;
  region: string;
  scannedAt: string;
  fingerprint: string;
  ec2Count: number;
  rdsCount: number;
  albCount: number;
  s3Count: number;
  alarmsCount: number;
  anomalies: Array<{ service: string; severity: string; message: string }>;
};

export type WatcherIncident = {
  id: string;
  title: string;
  severity: string;
  status: string;
  source: string;
  created_at: string;
  resolved_at: string | null;
  strategy: string | null;
  confidence: number | null;
  root_cause: string | null;
  rto: string | null;
  rpo: string | null;
  risk_level: string | null;
};

export type WatcherAudit = {
  id: string;
  created_at: string;
  actor: string;
  action: string;
  incident_id: string | null;
};

export type WatcherData = {
  snapshots: WatcherSnapshot[];
  incidents: WatcherIncident[];
  audits: WatcherAudit[];
};

export const getWatcherDataFn = createServerFn({ method: "GET" }).handler(async (): Promise<WatcherData> => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [snapRes, incRes, audRes] = await Promise.all([
    supabaseAdmin
      .from("aws_snapshots")
      .select("id, created_at, snapshot")
      .order("created_at", { ascending: false })
      .limit(50),
    supabaseAdmin
      .from("incidents")
      .select("id, title, severity, status, source, created_at, resolved_at, strategy, confidence, root_cause, rto, rpo, risk_level")
      .order("created_at", { ascending: false })
      .limit(10),
    supabaseAdmin
      .from("audit_logs")
      .select("id, created_at, actor, action, incident_id")
      .order("created_at", { ascending: false })
      .limit(25),
  ]);
  const snapshots: WatcherSnapshot[] = (snapRes.data ?? []).map((row) => {
    const raw = row.snapshot;
    const s: Record<string, unknown> =
      raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
    const len = (k: string) => (Array.isArray(s[k]) ? (s[k] as unknown[]).length : 0);
    const anomaliesRaw = Array.isArray(s.anomalies) ? (s.anomalies as unknown[]) : [];
    const anomalies = anomaliesRaw.map((a) => {
      const o = (a && typeof a === "object" ? a : {}) as Record<string, unknown>;
      return {
        service: typeof o.service === "string" ? o.service : "",
        severity: typeof o.severity === "string" ? o.severity : "low",
        message: typeof o.message === "string" ? o.message : "",
      };
    });
    return {
      id: row.id,
      created_at: row.created_at,
      region: typeof s.region === "string" ? s.region : "—",
      scannedAt: typeof s.scannedAt === "string" ? s.scannedAt : row.created_at,
      fingerprint: typeof s.fingerprint === "string" ? s.fingerprint : "",
      ec2Count: len("ec2"),
      rdsCount: len("rds"),
      albCount: len("alb"),
      s3Count: len("s3"),
      alarmsCount: len("alarms"),
      anomalies,
    };
  });
  return {
    snapshots,
    incidents: (incRes.data ?? []) as WatcherIncident[],
    audits: (audRes.data ?? []) as WatcherAudit[],
  };
});

export const verifyAwsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { verifyAwsConnection } = await import("./aws.server");
  return verifyAwsConnection();
});

export const scanAwsFn = createServerFn({ method: "GET" }).handler(async () => {
  console.log("[watcher] Run scan invoked");
  const { runAwsScan, fingerprint } = await import("./aws.server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  let scan;
  try {
    scan = await runAwsScan();
  } catch (e) {
    console.error("[watcher] AWS scan failed", (e as Error).message);
    throw new Error(`AWS scan failed: ${(e as Error).message}`);
  }

  const fp = fingerprint(scan);
  const { data: inserted, error: insErr } = await supabaseAdmin
    .from("aws_snapshots")
    .insert({ snapshot: { ...scan, fingerprint: fp } as never })
    .select("id, created_at")
    .single();
  if (insErr) {
    console.error("[watcher] Snapshot insert failed", insErr.message);
    throw new Error(`Snapshot insert failed: ${insErr.message}`);
  }
  console.log("[watcher] Snapshot inserted", inserted?.id);

  return {
    snapshotId: inserted?.id,
    region: scan.region,
    scannedAt: scan.scannedAt,
    counts: {
      ec2: scan.ec2.length,
      rds: scan.rds.length,
      s3: scan.s3.length,
      alb: scan.alb.length,
      alarms: scan.alarms.length,
      anomalies: scan.anomalies.length,
    },
    anomalies: scan.anomalies,
  };
});

export const startInvestigationFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        title: z.string().min(1).optional(),
        severity: z.enum(["low", "medium", "high", "critical"]).optional(),
        affectedServices: z.array(z.string()).optional(),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data }) => {
    const { runInvestigation } = await import("./orchestrator.server");
    return runInvestigation({
      title: data.title,
      severity: data.severity,
      affectedServices: data.affectedServices,
      source: "manual",
    });
  });

export const getReadinessFn = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: open } = await supabaseAdmin
    .from("incidents")
    .select("id")
    .neq("status", "resolved");
  const { data: last } = await supabaseAdmin
    .from("aws_snapshots")
    .select("created_at, snapshot")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const openCount = open?.length ?? 0;
  const score = Math.max(20, 100 - openCount * 15);
  return {
    openIncidents: openCount,
    readiness: score,
    lastScanAt: last?.created_at ?? null,
  };
});

export const testN8nFn = createServerFn({ method: "POST" }).handler(async () => {
  const { sendToN8n, getAppOrigin } = await import("./n8n.server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  // Create a real throwaway incident so the FK on approval_tokens is satisfied
  // and the Approve/Reject links in Gmail actually work end-to-end.
  const { data: incident, error: insErr } = await supabaseAdmin
    .from("incidents")
    .insert({
      title: "🧪 CloudRescue AI — n8n connectivity test",
      severity: "low",
      status: "awaiting_approval",
      source: "test_webhook",
      root_cause: "This is a test event triggered from the Settings page. No real AWS resource is affected.",
      strategy: "Verify your n8n workflow forwards this JSON to Gmail with two clickable buttons.",
      rto: "n/a",
      rpo: "n/a",
    })
    .select("id")
    .single();
  if (insErr || !incident) {
    return { ok: false, error: `Failed to create test incident: ${insErr?.message ?? "unknown"}` };
  }

  const res = await sendToN8n({
    id: incident.id,
    title: "🧪 CloudRescue AI — n8n connectivity test",
    severity: "low",
    root_cause: "This is a test event triggered from the Settings page. No real AWS resource is affected.",
    strategy: "Verify your n8n workflow forwards this JSON to Gmail with two clickable buttons.",
    rto: "n/a",
    rpo: "n/a",
    actions: [
      { title: "Confirm Gmail delivery", command: "echo 'approval email received'", risk: "low" },
    ],
  });
  return { ...res, sentTo: process.env.N8N_WEBHOOK_URL ? "configured" : "missing", appOrigin: await getAppOrigin(), testIncidentId: incident.id };
});

