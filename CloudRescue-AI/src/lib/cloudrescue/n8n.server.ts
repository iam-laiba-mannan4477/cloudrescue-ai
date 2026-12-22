// Sends approval requests to n8n. n8n is expected to forward via Gmail node
// with two buttons that link back to /api/public/incidents/:id/decision.
import { createHmac, randomBytes, timingSafeEqual } from "crypto";

export async function getAppOrigin(): Promise<string> {
  // 1) Explicit override wins.
  if (process.env.APP_BASE_URL) return process.env.APP_BASE_URL.replace(/\/$/, "");
  // 2) DB-managed setting (public.app_settings where key='app_url').
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", "app_url")
      .maybeSingle();
    const v = (data?.value as string | undefined)?.trim();
    if (v && /^https?:\/\//.test(v) && !/localhost/i.test(v)) {
      return v.replace(/\/$/, "");
    }
  } catch {
    /* fall through */
  }
  // 3) Lovable stable URL pattern.
  const projectId = process.env.SUPABASE_PROJECT_ID;
  if (projectId) return `https://project--${projectId}.lovable.app`;
  return "http://localhost:3000";
}


export function signApprovalToken(incidentId: string, decision: "approve" | "reject"): string {
  const secret = process.env.APPROVAL_HMAC_SECRET!;
  const raw = randomBytes(18).toString("hex");
  const payload = `${incidentId}.${decision}.${raw}`;
  const sig = createHmac("sha256", secret).update(payload).digest("hex").slice(0, 32);
  return `${payload}.${sig}`;
}

export function verifyApprovalToken(
  token: string,
): { incidentId: string; decision: "approve" | "reject" } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 4) return null;
    const [incidentId, decision, raw, sig] = parts;
    if (decision !== "approve" && decision !== "reject") return null;
    const secret = process.env.APPROVAL_HMAC_SECRET!;
    const expected = createHmac("sha256", secret)
      .update(`${incidentId}.${decision}.${raw}`)
      .digest("hex")
      .slice(0, 32);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return { incidentId, decision };
  } catch {
    return null;
  }
}

export async function sendToN8n(incident: {
  id: string;
  title: string;
  severity: string;
  root_cause: string | null;
  strategy: string | null;
  rto: string | null;
  rpo: string | null;
  actions: { title: string; command: string; risk: string }[];
}): Promise<{ ok: boolean; status?: number; error?: string }> {
  const url = process.env.N8N_WEBHOOK_URL;
  if (!url) return { ok: false, error: "N8N_WEBHOOK_URL not configured" };

  const origin = await getAppOrigin();
  const approveToken = signApprovalToken(incident.id, "approve");
  const rejectToken = signApprovalToken(incident.id, "reject");
  const body = JSON.stringify({
    type: "cloudrescue.recovery.awaiting_approval",
    incident,
    approve_url: `${origin}/api/public/incidents/${incident.id}/decision?token=${approveToken}`,
    reject_url: `${origin}/api/public/incidents/${incident.id}/decision?token=${rejectToken}`,
  });

  const sig = createHmac("sha256", process.env.N8N_HMAC_SECRET!).update(body).digest("hex");
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CloudRescue-Signature": sig,
      },
      body,
    });
    return { ok: res.ok, status: res.status };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
