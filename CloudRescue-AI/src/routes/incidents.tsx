import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, SeverityBadge } from "@/components/cloudrescue/AppShell";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import type { IncidentRow } from "@/lib/cloudrescue/types";

export const Route = createFileRoute("/incidents")({
  head: () => ({
    meta: [{ title: "Incidents — CloudRescue AI" }],
  }),
  component: IncidentsLayout,
});

function IncidentsLayout() {
  const [list, setList] = useState<IncidentRow[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data } = await supabase
        .from("incidents")
        .select("*")
        .order("created_at", { ascending: false });
      if (!cancelled) setList((data ?? []) as IncidentRow[]);
    }
    load();
    const t = setInterval(load, 10000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  return (
    <AppShell>
      <div className="mb-4 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Incidents</h1>
          <p className="text-sm text-muted-foreground">
            Live feed. Updated every 10 seconds. New incidents are opened automatically by the
            AWS watcher.
          </p>
        </div>
        <Link
          to="/"
          className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-accent"
        >
          + Manual investigation
        </Link>
      </div>
      {list.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-muted-foreground">
            No incidents yet. Trigger one from the Command Center, or wait for the watcher.
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-2">Incident</th>
                <th className="px-4 py-2">Source</th>
                <th className="px-4 py-2">Severity</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2">Created</th>
              </tr>
            </thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.id} className="border-t border-border hover:bg-accent/40">
                  <td className="px-4 py-3">
                    <Link
                      to="/incidents/$id"
                      params={{ id: i.id }}
                      className="font-medium hover:underline"
                    >
                      {i.title}
                    </Link>
                    <div className="text-xs text-muted-foreground">{i.id}</div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{i.source}</td>
                  <td className="px-4 py-3">
                    <SeverityBadge value={i.severity} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{i.status}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(i.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}
