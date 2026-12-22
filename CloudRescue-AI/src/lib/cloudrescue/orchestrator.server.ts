// Orchestrates: AWS scan -> persist evidence -> AI reasoning -> recovery plan -> n8n.
import { runAwsScan, type AwsScan } from "./aws.server";
import { reasonOverAws } from "./reason.server";
import { sendToN8n } from "./n8n.server";

export async function runInvestigation(opts: {
  title?: string;
  severity?: string;
  source?: string;
  affectedServices?: string[];
  scan?: AwsScan;
}) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  // 1. Scan
  const scan = opts.scan ?? (await runAwsScan());
  const services = opts.affectedServices ?? [
    ...new Set(scan.anomalies.map((a) => a.service)),
  ];
  const severity =
    opts.severity ??
    (scan.anomalies.some((a) => a.severity === "critical")
      ? "critical"
      : scan.anomalies.some((a) => a.severity === "high")
        ? "high"
        : "medium");

  // 2. Create incident
  const { data: incident, error: e1 } = await supabaseAdmin
    .from("incidents")
    .insert({
      title:
        opts.title ??
        (scan.anomalies[0]?.message ?? `AWS scan ${new Date().toISOString()}`),
      provider: "aws",
      environment: "production",
      severity,
      status: "investigating",
      affected_services: services,
      source: opts.source ?? "manual",
    })
    .select()
    .single();
  if (e1 || !incident) throw new Error(e1?.message ?? "incident insert failed");

  // 3. Persist evidence + investigation steps
  const stepRows = [
    {
      incident_id: incident.id,
      agent: "aws_dr_agent",
      label: "AWS DR Investigation",
      status: "completed",
      findings: [
        `Scanned region ${scan.region}`,
        `EC2 instances: ${scan.ec2.length}`,
        `RDS instances: ${scan.rds.length}`,
        `Load balancers: ${scan.alb.length}`,
        `Active CloudWatch alarms: ${scan.alarms.length}`,
        ...scan.anomalies.slice(0, 6).map((a) => `[${a.severity}] ${a.service}: ${a.message}`),
      ],
      completed_at: new Date().toISOString(),
    },
  ];
  await supabaseAdmin.from("investigation_steps").insert(stepRows);
  await supabaseAdmin.from("cloud_evidence").insert([
    {
      incident_id: incident.id,
      provider: "aws",
      service: "ec2",
      evidence: scan.ec2 as never,
      summary: `${scan.ec2.length} instances`,
    },
    {
      incident_id: incident.id,
      provider: "aws",
      service: "rds",
      evidence: scan.rds as never,
      summary: `${scan.rds.length} databases`,
    },
    {
      incident_id: incident.id,
      provider: "aws",
      service: "alb",
      evidence: scan.alb as never,
      summary: `${scan.alb.length} load balancers`,
    },
    {
      incident_id: incident.id,
      provider: "aws",
      service: "cloudwatch",
      evidence: scan.alarms as never,
      summary: `${scan.alarms.length} active alarms`,
    },
  ]);

  // 4. AI reasoning
  let plan;
  try {
    plan = await reasonOverAws(scan);
  } catch (e) {
    await supabaseAdmin
      .from("incidents")
      .update({
        status: "failed",
        root_cause: `AI reasoning failed: ${(e as Error).message}`,
      })
      .eq("id", incident.id);
    throw e;
  }

  await supabaseAdmin.from("investigation_steps").insert({
    incident_id: incident.id,
    agent: "recovery_planner_agent",
    label: "Recovery Planner",
    status: "completed",
    findings: [
      `Strategy: ${plan.strategy}`,
      `Confidence: ${plan.confidence}%`,
      `${plan.actions.length} actions queued for human approval`,
    ],
    completed_at: new Date().toISOString(),
  });

  await supabaseAdmin.from("recovery_actions").insert(
    plan.actions.map((a, i) => ({
      incident_id: incident.id,
      ord: i,
      title: a.title,
      command: a.command,
      risk: a.risk,
    })),
  );

  await supabaseAdmin
    .from("incidents")
    .update({
      status: "awaiting_approval",
      root_cause: plan.root_cause,
      confidence: Math.round(plan.confidence),
      rto: plan.rto,
      rpo: plan.rpo,
      risk_level: plan.risk_level,
      risk_score: Math.round(plan.risk_score),
      strategy: plan.strategy,
    })
    .eq("id", incident.id);

  await supabaseAdmin.from("audit_logs").insert({
    incident_id: incident.id,
    actor: "system",
    action: "plan_ready",
    payload: { strategy: plan.strategy, confidence: plan.confidence },
  });

  // 5. Send to n8n -> Gmail
  const sent = await sendToN8n({
    id: incident.id,
    title: incident.title,
    severity: incident.severity,
    root_cause: plan.root_cause,
    strategy: plan.strategy,
    rto: plan.rto,
    rpo: plan.rpo,
    actions: plan.actions,
  });

  await supabaseAdmin.from("audit_logs").insert({
    incident_id: incident.id,
    actor: "system",
    action: sent.ok ? "n8n_notified" : "n8n_failed",
    payload: sent,
  });

  return { incident_id: incident.id, plan, n8n: sent };
}
