// Continuous AWS watcher. Called every 5 minutes by pg_cron.
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/watcher/tick")({
  server: {
    handlers: {
      POST: async () => {
        const { runAwsScan, fingerprint } = await import("@/lib/cloudrescue/aws.server");
        const { runInvestigation } = await import("@/lib/cloudrescue/orchestrator.server");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        let scan;
        try {
          scan = await runAwsScan();
        } catch (e) {
          return Response.json(
            { ok: false, error: (e as Error).message, hint: "Check AWS_* secrets." },
            { status: 200 },
          );
        }

        // Persist latest snapshot for dashboard + diffing.
        const fp = fingerprint(scan);
        await supabaseAdmin.from("aws_snapshots").insert({
          snapshot: { ...scan, fingerprint: fp } as never,
        });

        if (scan.anomalies.length === 0) {
          return Response.json({
            ok: true,
            anomalies: 0,
            region: scan.region,
            message: "no anomalies",
          });
        }

        // Dedup: skip if an unresolved incident with the same fingerprint already exists.
        const { data: openIncidents } = await supabaseAdmin
          .from("incidents")
          .select("id, title")
          .neq("status", "resolved")
          .eq("source", "watcher")
          .gte("created_at", new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString());

        const recentTitles = new Set((openIncidents ?? []).map((i) => i.title));
        const summary = `[watcher] ${scan.anomalies.length} anomaly${scan.anomalies.length === 1 ? "" : "ies"}: ${scan.anomalies[0].message}`;
        if (recentTitles.has(summary)) {
          return Response.json({ ok: true, deduped: true, anomalies: scan.anomalies.length });
        }

        const result = await runInvestigation({
          title: summary,
          source: "watcher",
          scan,
        });
        return Response.json({ ok: true, ...result });
      },
    },
  },
});
