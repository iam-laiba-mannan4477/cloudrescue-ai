// Approve/reject from Gmail link. Token is HMAC-signed.
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/incidents/$id/decision")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const url = new URL(request.url);
        const token = url.searchParams.get("token") ?? "";
        const { verifyApprovalToken } = await import("@/lib/cloudrescue/n8n.server");
        const parsed = verifyApprovalToken(token);
        if (!parsed || parsed.incidentId !== params.id) {
          return html("Invalid or expired approval link.", 400);
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // Log pre-validation state for debugging.
        const tokenId = token.slice(-12);
        const { data: existing } = await supabaseAdmin
          .from("approval_tokens")
          .select("token, used_at, decision, incident_id")
          .eq("token", token)
          .maybeSingle();
        console.log("[decision] token=…%s incident=%s decision=%s pre-existing=%o", tokenId, params.id, parsed.decision, existing);

        if (existing) {
          return html(`This approval link has already been used (at ${existing.used_at}).`, 409);
        }

        // Single-use insert. Distinguish unique-violation (real reuse) from other errors.
        const { error: insErr } = await supabaseAdmin
          .from("approval_tokens")
          .insert({
            token,
            incident_id: params.id,
            decision: parsed.decision,
            used_at: new Date().toISOString(),
          });
        if (insErr) {
          console.error("[decision] insert failed code=%s message=%s details=%s", insErr.code, insErr.message, insErr.details);
          if (insErr.code === "23505") {
            return html("This approval link has already been used.", 409);
          }
          if (insErr.code === "23503") {
            return html(`Incident <code>${params.id}</code> no longer exists (foreign key violation). Generate a new test webhook.`, 404);
          }
          return html(`Could not record decision: ${insErr.message}`, 500);
        }


        const newStatus =
          parsed.decision === "approve" ? "executing" : "rejected";
        await supabaseAdmin
          .from("incidents")
          .update({ status: newStatus })
          .eq("id", params.id);

        await supabaseAdmin.from("audit_logs").insert({
          incident_id: params.id,
          actor: "email_approver",
          action: parsed.decision,
          payload: { via: "n8n_gmail" },
        });

        if (parsed.decision === "approve") {
          // Simulate execution (READ_ONLY_MODE is on by default).
          const readOnly = (process.env.READ_ONLY_MODE ?? "true").toLowerCase() !== "false";
          const { data: actions } = await supabaseAdmin
            .from("recovery_actions")
            .select("id, command")
            .eq("incident_id", params.id);
          for (const a of actions ?? []) {
            await supabaseAdmin
              .from("recovery_actions")
              .update({
                approval_status: "approved",
                executed_at: new Date().toISOString(),
                execution_output: readOnly
                  ? `[READ_ONLY_MODE] would run: ${a.command}`
                  : `executed: ${a.command}`,
              })
              .eq("id", a.id);
          }
          await supabaseAdmin
            .from("incidents")
            .update({ status: "resolved", resolved_at: new Date().toISOString() })
            .eq("id", params.id);
        }

        const { getAppOrigin } = await import("@/lib/cloudrescue/n8n.server");
        const incidentUrl = `${await getAppOrigin()}/incidents/${params.id}`;

        const color = parsed.decision === "approve" ? "#10b981" : "#ef4444";
        return html(
          `<div style="font-size:12px;text-transform:uppercase;letter-spacing:.1em;color:#8b949e;margin-bottom:8px">Decision recorded</div>
           <div style="font-size:22px;font-weight:600;color:${color};margin-bottom:6px">${parsed.decision.toUpperCase()}</div>
           <div style="font-size:12px;color:#8b949e;margin-bottom:18px">Incident <code>${params.id}</code></div>
           <a href="${incidentUrl}" style="display:inline-block;background:#238636;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:500">Open incident in dashboard →</a>`,
          200,
        );
      },
    },
  },
});

function html(body: string, status: number) {
  return new Response(
    `<!doctype html><meta charset="utf-8"><title>CloudRescue AI</title><body style="font-family:system-ui;background:#0b0d10;color:#e6edf3;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px"><div style="max-width:520px;border:1px solid #30363d;border-radius:12px;padding:24px"><h1 style="margin:0 0 12px;font-size:18px">CloudRescue AI</h1>${body}</div>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}
