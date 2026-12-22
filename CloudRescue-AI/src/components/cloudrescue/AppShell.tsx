import { Link, useRouterState } from "@tanstack/react-router";
import { Activity, AlertTriangle, Database, Settings, ShieldAlert, Cloud, Radar } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Command Center", icon: Activity },
  { to: "/watcher", label: "AI Watcher", icon: Radar },
  { to: "/incidents", label: "Incidents", icon: AlertTriangle },
  { to: "/backups", label: "Backups", icon: Database },
  { to: "/settings", label: "Cloud Settings", icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-border bg-sidebar md:flex md:flex-col">
          <div className="flex items-center gap-2 px-5 py-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-destructive/15 text-destructive">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold leading-tight">CloudRescue AI</div>
              <div className="text-[11px] text-muted-foreground">Multi-Cloud DR</div>
            </div>
          </div>
          <nav className="flex-1 space-y-1 px-3">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active =
                item.to === "/"
                  ? pathname === "/"
                  : pathname === item.to || pathname.startsWith(item.to + "/");
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-border p-4 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-2">
              <Cloud className="h-3.5 w-3.5" />
              READ_ONLY_MODE = true
            </div>
            <div className="mt-1">v0.1 · demo build</div>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          <header className="flex items-center justify-between border-b border-border bg-background/80 px-6 py-3 backdrop-blur">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Disaster Recovery Command
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-muted-foreground">Orchestrator: ready</span>
            </div>
          </header>
          <div className="mx-auto max-w-7xl p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

export function StatusDot({ tone }: { tone: "ok" | "warning" | "danger" | "muted" }) {
  const cls =
    tone === "ok"
      ? "bg-emerald-500"
      : tone === "warning"
        ? "bg-amber-500"
        : tone === "danger"
          ? "bg-red-500"
          : "bg-muted-foreground";
  return <span className={cn("inline-block h-2 w-2 rounded-full", cls)} />;
}

export function SeverityBadge({ value }: { value: string }) {
  const map: Record<string, string> = {
    low: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    medium: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    high: "bg-orange-500/15 text-orange-400 border-orange-500/30",
    critical: "bg-red-500/15 text-red-400 border-red-500/30",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide",
        map[value] ?? "bg-muted text-muted-foreground border-border",
      )}
    >
      {value}
    </span>
  );
}
