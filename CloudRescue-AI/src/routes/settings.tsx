import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/cloudrescue/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { verifyAwsFn, testN8nFn } from "@/lib/cloudrescue/cloudrescue.functions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Cloud Settings — CloudRescue AI" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const [aws, setAws] = useState<{ ok: boolean; region: string; error?: string } | null>(null);

  const [n8n, setN8n] = useState<{ ok: boolean; status?: number; error?: string; sentTo?: string } | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    verifyAwsFn()
      .then(setAws)
      .catch((e) => setAws({ ok: false, region: "?", error: e.message }));
  }, []);

  async function runN8nTest() {
    setSending(true);
    setN8n(null);
    try {
      const res = await testN8nFn();
      setN8n(res);
    } catch (e) {
      setN8n({ ok: false, error: (e as Error).message });
    } finally {
      setSending(false);
    }
  }

  return (
    <AppShell>
      <h1 className="text-2xl font-semibold tracking-tight">Cloud connections</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        All secrets live server-side. The frontend only triggers server functions — it never sees
        cloud credentials. See the{" "}
        <a href="/watcher" className="text-primary underline underline-offset-2">AI Watcher Command Center</a>{" "}
        for live scan status.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-sm">
              AWS Account
              <Status ok={aws?.ok} loading={!aws} />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <div>Region: <code>{aws?.region}</code></div>
            {aws?.error && <div className="text-red-400">Error: {aws.error}</div>}
            <div>
              Required secrets: <code>AWS_ACCESS_KEY_ID</code>,{" "}
              <code>AWS_SECRET_ACCESS_KEY</code>, <code>AWS_REGION</code>.
            </div>
            <div>Recommended IAM policy: <code>ReadOnlyAccess</code> while testing.</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">AI Reasoning</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs text-muted-foreground">
            <div>Provider: Lovable AI Gateway</div>
            <div>Model: <code>google/gemini-3-flash-preview</code></div>
            <div>Secret: <code>LOVABLE_API_KEY</code> (auto-provisioned)</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">n8n + Gmail approval</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <div>
              Secret <code>N8N_WEBHOOK_URL</code> receives signed JSON on every plan_ready event.
              Verify the <code>X-CloudRescue-Signature</code> header in n8n using{" "}
              <code>N8N_HMAC_SECRET</code>.
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-2 font-mono text-[10px]">
              {`POST {N8N_WEBHOOK_URL}
Headers: X-CloudRescue-Signature: <hmac-sha256(body, N8N_HMAC_SECRET)>
Body: {
  "type": "cloudrescue.recovery.awaiting_approval",
  "incident": {...},
  "approve_url": "https://<app>/api/public/incidents/<id>/decision?token=...",
  "reject_url":  "https://<app>/api/public/incidents/<id>/decision?token=..."
}`}
            </div>
            <div>
              In n8n: Webhook → Code (verify signature) → Gmail "Send" with HTML containing the two
              URLs as buttons → Respond to Webhook. Import the ready-made workflow from{" "}
              <code>CloudRescue-AI/n8n/cloudrescue-approval-workflow.json</code>.
            </div>
            <div className="flex items-center gap-2 pt-2">
              <Button size="sm" onClick={runN8nTest} disabled={sending}>
                {sending ? "Sending…" : "Send test webhook"}
              </Button>
              {n8n && (
                <span
                  className={
                    "rounded-md border px-2 py-0.5 text-[11px] " +
                    (n8n.ok
                      ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-400"
                      : "border-red-500/30 bg-red-500/15 text-red-400")
                  }
                >
                  {n8n.ok ? `n8n responded ${n8n.status}` : (n8n.error ?? `failed ${n8n.status ?? ""}`)}
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Continuous watcher</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs text-muted-foreground">
            <div>pg_cron job: <code>cloudrescue-aws-watcher</code> · every 5 minutes</div>
            <div>
              Calls <code>POST /api/public/watcher/tick</code> which scans AWS, dedups via
              fingerprint, and triggers the AI agent when new anomalies appear.
            </div>
            <div>
              Update the app URL the cron calls back into:
              <pre className="mt-1 rounded bg-muted/30 p-2 text-[10px]">
{`update public.app_settings
   set value = 'https://your-app.lovable.app'
 where key = 'app_url';`}
              </pre>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Execution safety</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs text-muted-foreground">
            <div>
              <code>READ_ONLY_MODE=true</code> (default). Approved actions are logged but never
              sent to AWS.
            </div>
            <div>Set to <code>false</code> only after end-to-end testing with a non-prod account.</div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function Status({ ok, loading }: { ok?: boolean; loading: boolean }) {
  if (loading) return <span className="text-[11px] text-muted-foreground">checking…</span>;
  return (
    <span
      className={
        "rounded-md border px-2 py-0.5 text-[11px] uppercase tracking-wide " +
        (ok
          ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-400"
          : "border-red-500/30 bg-red-500/15 text-red-400")
      }
    >
      {ok ? "Connected" : "Not connected"}
    </span>
  );
}
