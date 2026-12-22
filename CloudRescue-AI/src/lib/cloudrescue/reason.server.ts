// AI reasoning: evidence in, structured recovery plan out.
import { generateText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import type { AwsScan } from "./aws.server";

const PlanSchema = z.object({
  root_cause: z.string(),
  confidence: z.number().min(0).max(100),
  rto: z.string(),
  rpo: z.string(),
  risk_level: z.enum(["low", "medium", "high", "critical"]),
  risk_score: z.number().min(0).max(100),
  strategy: z.string(),
  actions: z
    .array(
      z.object({
        title: z.string(),
        command: z.string(),
        risk: z.enum(["low", "medium", "high"]),
      }),
    )
    .min(1)
    .max(8),
  validation: z.array(z.string()).min(1).max(8),
});

export type Plan = z.infer<typeof PlanSchema>;

const SCHEMA_DESCRIPTION = `{
  "root_cause": string,
  "confidence": number 0-100,
  "rto": string (e.g. "10-15 minutes"),
  "rpo": string (e.g. "2 minutes"),
  "risk_level": "low" | "medium" | "high" | "critical",
  "risk_score": number 0-100,
  "strategy": string,
  "actions": [ { "title": string, "command": string, "risk": "low"|"medium"|"high" } ]  (1-8 items),
  "validation": [ string ] (1-8 items)
}`;

const SYSTEM = `You are CloudRescue AI, a senior cloud SRE. Given AWS evidence (EC2, RDS, ALB target health, CloudWatch alarms, detected anomalies), produce:
- the most likely root cause,
- an ordered, minimal recovery plan that a human will approve before execution,
- a validation checklist to confirm recovery.

Rules: only suggest read-only or well-known safe AWS CLI commands. Prefer reversible actions. Use RDS read-replica promotion or Route53 weighted failover for primary-region failures. Each command must be runnable as-is with placeholders the operator can fill in. Never invent resources that aren't in the evidence.

Respond with ONE JSON object only, no prose, no markdown fences, matching exactly this shape:
${SCHEMA_DESCRIPTION}`;

function extractJson(text: string): unknown {
  let cleaned = text.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
  const start = cleaned.search(/[\{\[]/);
  const endChar = start !== -1 && cleaned[start] === "[" ? "]" : "}";
  const end = cleaned.lastIndexOf(endChar);
  if (start === -1 || end === -1) throw new Error("No JSON found in model response");
  cleaned = cleaned.substring(start, end + 1);
  try {
    return JSON.parse(cleaned);
  } catch {
    cleaned = cleaned.replace(/,\s*}/g, "}").replace(/,\s*]/g, "]").replace(/[\x00-\x1F\x7F]/g, " ");
    return JSON.parse(cleaned);
  }
}

export async function reasonOverAws(scan: AwsScan): Promise<Plan> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("Missing LOVABLE_API_KEY");

  const gateway = createLovableAiGatewayProvider(key);

  const evidenceJson = JSON.stringify(
    {
      region: scan.region,
      anomalies: scan.anomalies,
      ec2_summary: { total: scan.ec2.length, by_state: countBy(scan.ec2, "state") },
      rds: scan.rds,
      alb: scan.alb.map((l) => ({
        name: l.name,
        state: l.state,
        target_groups: l.targetGroups,
      })),
      alarms: scan.alarms,
    },
    null,
    2,
  );

  const { text } = await generateText({
    model: gateway("google/gemini-3-flash-preview"),
    system: SYSTEM,
    prompt: `AWS evidence:\n\n\`\`\`json\n${evidenceJson}\n\`\`\`\n\nReturn the JSON object now.`,
  });

  const raw = extractJson(text);
  const parsed = PlanSchema.safeParse(raw);
  if (parsed.success) return parsed.data;

  // One repair attempt: tell the model what was wrong.
  const { text: text2 } = await generateText({
    model: gateway("google/gemini-3-flash-preview"),
    system: SYSTEM,
    prompt: `Your previous JSON did not match the schema. Errors:\n${JSON.stringify(parsed.error.issues)}\n\nPrevious output:\n${text}\n\nReturn a corrected JSON object only.`,
  });
  return PlanSchema.parse(extractJson(text2));
}

function countBy<T extends Record<string, unknown>>(arr: T[], key: keyof T) {
  return arr.reduce<Record<string, number>>((acc, item) => {
    const k = String(item[key] ?? "unknown");
    acc[k] = (acc[k] ?? 0) + 1;
    return acc;
  }, {});
}
