"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ROLE_NAV_ITEMS } from "@/lib/navigation";
import { ROLE_METADATA, type UserRole } from "@/types/roles";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { TeacherBriefPanel } from "@/features/ai/teacher-brief-panel";
import { StudyPlannerPanel } from "@/features/ai/study-planner-panel";

interface KpiItem {
  label: string;
  value: string;
  helper: string;
}

export function RoleKpiDashboard({ role }: { role: UserRole }) {
  const meta = ROLE_METADATA[role];
  const modules = ROLE_NAV_ITEMS[role].filter((item) => item.href !== meta.dashboardPath);

  const [kpis, setKpis] = React.useState<KpiItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadKpis = React.useCallback(async () => {
    const res = await fetch("/api/v1/dashboard/overview");
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error?.message ?? "Failed to load dashboard metrics.");
    }
    return (json.data?.kpis ?? []) as KpiItem[];
  }, []);

  const reload = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setKpis(await loadKpis());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setIsLoading(false);
    }
  }, [loadKpis]);

  React.useEffect(() => {
    let active = true;
    loadKpis()
      .then((data) => {
        if (active) setKpis(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load dashboard.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadKpis]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${meta.label} Dashboard`}
        description={meta.description}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: meta.label }]}
      />

      {isLoading ? (
        <LoadingState message="Loading live school metrics..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <Card key={kpi.label}>
              <CardHeader className="pb-2">
                <CardDescription>{kpi.label}</CardDescription>
                <CardTitle className="text-2xl font-semibold">{kpi.value}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">{kpi.helper}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {role === "teacher" && <TeacherBriefPanel />}
      {(role === "student" || role === "parent") && <StudyPlannerPanel />}

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Quick Access Modules
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="group">
                <Card className="h-full transition-colors group-hover:border-primary/50">
                  <CardHeader className="flex flex-row items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <CardTitle className="text-sm">{item.label}</CardTitle>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </CardHeader>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
