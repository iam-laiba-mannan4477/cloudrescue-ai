// Real AWS read-only scan. Only Describe*/List*/Get* calls — never mutates.
import { EC2Client, DescribeInstancesCommand } from "@aws-sdk/client-ec2";
import { RDSClient, DescribeDBInstancesCommand } from "@aws-sdk/client-rds";
import {
  ElasticLoadBalancingV2Client,
  DescribeLoadBalancersCommand,
  DescribeTargetGroupsCommand,
  DescribeTargetHealthCommand,
} from "@aws-sdk/client-elastic-load-balancing-v2";
import { CloudWatchClient, DescribeAlarmsCommand } from "@aws-sdk/client-cloudwatch";
import { S3Client, ListBucketsCommand } from "@aws-sdk/client-s3";

export interface AwsScan {
  region: string;
  scannedAt: string;
  ec2: { id: string; state: string; type: string; az: string }[];
  rds: { id: string; status: string; engine: string; az: string; multiAz: boolean }[];
  s3: { name: string; createdAt: string }[];
  alb: {
    arn: string;
    name: string;
    state: string;
    targetGroups: { name: string; healthy: number; unhealthy: number; total: number }[];
  }[];
  alarms: { name: string; state: string; metric: string; reason: string }[];
  anomalies: { service: string; severity: "low" | "medium" | "high" | "critical"; message: string }[];
}

function creds() {
  const region = process.env.AWS_REGION || "us-east-1";
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  if (!accessKeyId || !secretAccessKey) {
    throw new Error("AWS credentials are not configured (AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY).");
  }
  return { region, credentials: { accessKeyId, secretAccessKey } };
}

export async function verifyAwsConnection(): Promise<{ ok: boolean; region: string; error?: string }> {
  try {
    const c = creds();
    const ec2 = new EC2Client(c);
    await ec2.send(new DescribeInstancesCommand({ MaxResults: 5 }));
    return { ok: true, region: c.region };
  } catch (e) {
    return { ok: false, region: process.env.AWS_REGION || "us-east-1", error: (e as Error).message };
  }
}

export async function runAwsScan(): Promise<AwsScan> {
  const c = creds();
  const ec2Client = new EC2Client(c);
  const rdsClient = new RDSClient(c);
  const elbClient = new ElasticLoadBalancingV2Client(c);
  const cwClient = new CloudWatchClient(c);
  const s3Client = new S3Client(c);

  console.log("[watcher] AWS scan started", { region: c.region });

  const [ec2Res, rdsRes, lbRes, alarmRes, s3Res] = await Promise.all([
    ec2Client.send(new DescribeInstancesCommand({})).catch((e) => { console.error("[watcher] EC2 error", e.message); return { Reservations: [] }; }),
    rdsClient.send(new DescribeDBInstancesCommand({})).catch((e) => { console.error("[watcher] RDS error", e.message); return { DBInstances: [] }; }),
    elbClient.send(new DescribeLoadBalancersCommand({})).catch((e) => { console.error("[watcher] ELB error", e.message); return { LoadBalancers: [] }; }),
    cwClient.send(new DescribeAlarmsCommand({ StateValue: "ALARM" })).catch((e) => { console.error("[watcher] CW error", e.message); return { MetricAlarms: [] }; }),
    s3Client.send(new ListBucketsCommand({})).catch((e) => { console.error("[watcher] S3 error", e.message); return { Buckets: [] }; }),
  ]);

  const ec2 = (ec2Res.Reservations ?? []).flatMap((r) =>
    (r.Instances ?? []).map((i) => ({
      id: i.InstanceId ?? "",
      state: i.State?.Name ?? "unknown",
      type: i.InstanceType ?? "",
      az: i.Placement?.AvailabilityZone ?? "",
    })),
  );

  const rds = (rdsRes.DBInstances ?? []).map((d) => ({
    id: d.DBInstanceIdentifier ?? "",
    status: d.DBInstanceStatus ?? "unknown",
    engine: d.Engine ?? "",
    az: d.AvailabilityZone ?? "",
    multiAz: !!d.MultiAZ,
  }));

  const lbs = lbRes.LoadBalancers ?? [];
  const alb = await Promise.all(
    lbs.map(async (lb) => {
      const tgRes = await elbClient
        .send(new DescribeTargetGroupsCommand({ LoadBalancerArn: lb.LoadBalancerArn }))
        .catch(() => ({ TargetGroups: [] }));
      const targetGroups = await Promise.all(
        (tgRes.TargetGroups ?? []).map(async (tg) => {
          const hh = await elbClient
            .send(new DescribeTargetHealthCommand({ TargetGroupArn: tg.TargetGroupArn }))
            .catch(() => ({ TargetHealthDescriptions: [] }));
          const targets = hh.TargetHealthDescriptions ?? [];
          const healthy = targets.filter((t) => t.TargetHealth?.State === "healthy").length;
          return {
            name: tg.TargetGroupName ?? "",
            healthy,
            unhealthy: targets.length - healthy,
            total: targets.length,
          };
        }),
      );
      return {
        arn: lb.LoadBalancerArn ?? "",
        name: lb.LoadBalancerName ?? "",
        state: lb.State?.Code ?? "unknown",
        targetGroups,
      };
    }),
  );

  const alarms = (alarmRes.MetricAlarms ?? []).map((a) => ({
    name: a.AlarmName ?? "",
    state: a.StateValue ?? "",
    metric: a.MetricName ?? "",
    reason: a.StateReason ?? "",
  }));

  const s3 = (s3Res.Buckets ?? []).map((b) => ({
    name: b.Name ?? "",
    createdAt: b.CreationDate?.toISOString() ?? "",
  }));

  console.log("[watcher] counts", { ec2: ec2.length, rds: rds.length, s3: s3.length, alb: alb.length, alarms: alarms.length });

  const anomalies: AwsScan["anomalies"] = [];

  for (const i of ec2) {
    if (i.state === "stopped" || i.state === "stopping" || i.state === "terminated") {
      anomalies.push({
        service: "EC2",
        severity: i.state === "terminated" ? "high" : "medium",
        message: `Instance ${i.id} is ${i.state} (${i.type} in ${i.az}).`,
      });
    }
  }
  for (const d of rds) {
    if (!["available", "backing-up"].includes(d.status)) {
      anomalies.push({
        service: "RDS",
        severity: "critical",
        message: `RDS ${d.id} (${d.engine}) status=${d.status}.`,
      });
    }
  }
  for (const lb of alb) {
    for (const tg of lb.targetGroups) {
      if (tg.total > 0 && tg.healthy === 0) {
        anomalies.push({
          service: "ALB",
          severity: "critical",
          message: `Target group ${tg.name} on ${lb.name} has 0 healthy targets (${tg.unhealthy} unhealthy).`,
        });
      } else if (tg.total > 0 && tg.unhealthy > tg.healthy) {
        anomalies.push({
          service: "ALB",
          severity: "high",
          message: `Target group ${tg.name} on ${lb.name}: ${tg.unhealthy}/${tg.total} targets unhealthy.`,
        });
      }
    }
  }
  for (const a of alarms) {
    anomalies.push({
      service: "CloudWatch",
      severity: "high",
      message: `Alarm ${a.name} in ALARM: ${a.reason}`,
    });
  }

  return {
    region: c.region,
    scannedAt: new Date().toISOString(),
    ec2,
    rds,
    s3,
    alb,
    alarms,
    anomalies,
  };
}

export function fingerprint(scan: AwsScan): string {
  // Deterministic anomaly fingerprint for dedup across watcher ticks.
  return scan.anomalies
    .map((a) => `${a.service}|${a.severity}|${a.message}`)
    .sort()
    .join("\n");
}
