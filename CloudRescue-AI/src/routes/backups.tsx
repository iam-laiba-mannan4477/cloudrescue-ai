import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/cloudrescue/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Database } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/backups")({
  head: () => ({
    meta: [{ title: "AWS Snapshots — CloudRescue AI" }],
  }),
  component: BackupsPage,
});

interface SnapRow {
  id: string;
  created_at: string;
  snapshot: {
    region: string;
    ec2: unknown[];
    rds: { id: string; status: string; engine: string; multiAz: boolean }[];
    alb: { name: string }[];
    alarms: unknown[];
    anomalies: { service: string; severity: string; message: string }[];
  };
}

function BackupsPage() {
  const [snaps, setSnaps] = useState<SnapRow[]>([]);

  useEffect(() => {
    supabase
      .from("aws_snapshots")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(12)
      .then(({ data }) => setSnaps((data ?? []) as unknown as SnapRow[]));
  }, []);

  const latest = snaps[0];

  return (
    <AppShell>
      <h1 className="text-2xl font-semibold tracking-tight">AWS state snapshots</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Every watcher tick captures a snapshot of EC2, RDS, ALB, and CloudWatch alarms so we can
        diff changes between scans.
      </p>

      {latest && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            title="Region"
            value={latest.snapshot.region}
            sub={new Date(latest.created_at).toLocaleString()}
          />
          <SummaryCard title="EC2 instances" value={String(latest.snapshot.ec2.length)} />
          <SummaryCard title="RDS databases" value={String(latest.snapshot.rds.length)} />
          <SummaryCard
            title="Anomalies"
            value={String(latest.snapshot.anomalies.length)}
            sub={latest.snapshot.anomalies[0]?.message ?? "none"}
          />
        </div>
      )}

      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        Last {snaps.length} scans
      </h2>
      <div className="mt-3 space-y-2">
        {snaps.length === 0 && (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              No snapshots yet. The watcher will populate this list every 5 minutes.
            </CardContent>
          </Card>
        )}
        {snaps.map((s) => (
          <Card key={s.id}>
            <CardContent className="flex items-center justify-between gap-3 p-3 text-xs">
              <div className="flex items-center gap-3">
                <Database className="h-4 w-4 text-sky-400" />
                <div>
                  <div className="font-medium text-foreground">
                    {new Date(s.created_at).toLocaleString()}
                  </div>
                  <div className="text-muted-foreground">
                    {s.snapshot.region} · {s.snapshot.ec2.length} EC2 ·{" "}
                    {s.snapshot.rds.length} RDS · {s.snapshot.alb.length} ALB
                  </div>
                </div>
              </div>
              <div
                className={
                  s.snapshot.anomalies.length > 0
                    ? "rounded border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-red-300"
                    : "rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300"
                }
              >
                {s.snapshot.anomalies.length} anomaly
                {s.snapshot.anomalies.length === 1 ? "" : "ies"}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}

function SummaryCard({ title, value, sub }: { title: string; value: string; sub?: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold">{value}</div>
        {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
      </CardContent>
    </Card>
  );
}
