"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, TrendingUp } from "lucide-react";
import { ROLE_NAV_ITEMS } from "@/lib/navigation";
import { ROLE_METADATA, type UserRole } from "@/types/roles";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DashboardSkeleton, ErrorState } from "@/components/ui/states";
import { TeacherBriefPanel } from "@/features/ai/teacher-brief-panel";
import { StudyPlannerPanel } from "@/features/ai/study-planner-panel";

const PRIORITY_ACTIONS: Partial<Record<UserRole, Array<{ label: string; href: string }>>> = {
  teacher: [
    { label: "Take Attendance", href: "/teacher/attendance" },
    { label: "Post Class Diary", href: "/teacher/diary" },
    { label: "Enter Exam Marks", href: "/teacher/marks" },
  ],
  school_admin: [
    { label: "Manage Students", href: "/admin/students" },
    { label: "Academic Setup", href: "/admin/academics" },
    { label: "Publish Notices", href: "/admin/notices" },
  ],
  accountant: [
    { label: "Review Payments", href: "/accountant/payments" },
    { label: "Manage Invoices", href: "/accountant/invoices" },
    { label: "Fee Structures", href: "/accountant/fee-structures" },
  ],
  parent: [
    { label: "Today’s Diary", href: "/parent/diary" },
    { label: "Fee Status", href: "/parent/fees" },
    { label: "Exam Results", href: "/parent/results" },
  ],
  student: [
    { label: "Today’s Diary", href: "/student/diary" },
    { label: "Class Routine", href: "/student/routine" },
    { label: "Exam Results", href: "/student/results" },
  ],
  super_admin: [
    { label: "Platform Overview", href: "/super-admin" },
    { label: "Profile & Settings", href: "/profile" },
  ],
};

interface KpiItem {
  label: string;
  value: string;
  helper: string;
}

interface PlatformSchoolItem {
  id: string;
  code: string;
  name: string;
  nameBn?: string;
  isActive: boolean;
}

export function RoleKpiDashboard({ role }: { role: UserRole }) {
  const meta    = ROLE_METADATA[role];
  const modules = ROLE_NAV_ITEMS[role].filter((item) => item.href !== meta.dashboardPath);

  const [kpis,      setKpis]      = React.useState<KpiItem[]>([]);
  const [schools,   setSchools]   = React.useState<PlatformSchoolItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error,     setError]     = React.useState<string | null>(null);

  const loadOverview = React.useCallback(async () => {
    const res  = await fetch("/api/v1/dashboard/overview");
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load dashboard metrics.");
    return {
      kpis:    (json.data?.kpis    ?? []) as KpiItem[],
      schools: (json.data?.schools ?? []) as PlatformSchoolItem[],
    };
  }, []);

  const reload = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await loadOverview();
      setKpis(data.kpis);
      setSchools(data.schools);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setIsLoading(false);
    }
  }, [loadOverview]);

  React.useEffect(() => {
    let active = true;
    loadOverview()
      .then((data) => { if (active) { setKpis(data.kpis); setSchools(data.schools); } })
      .catch((err)  => { if (active) setError(err instanceof Error ? err.message : "Failed to load dashboard."); })
      .finally(()   => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [loadOverview]);

  return (
    <div className="space-y-8">
      <PageHeader
        title={`${meta.label} Dashboard`}
        description={meta.description}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: meta.label }]}
      />

      {/* Priority Actions */}
      {(PRIORITY_ACTIONS[role]?.length ?? 0) > 0 && (
        <div className="flex flex-wrap items-center gap-2.5">
          {(PRIORITY_ACTIONS[role] ?? []).map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary/60"
            >
              {action.label}
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
          ))}
        </div>
      )}

      {/* KPI Grid */}
      {isLoading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <Card
              key={kpi.label}
              className="card-interactive hover:border-primary/30"
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardDescription className="text-xs font-medium uppercase tracking-wide">
                    {kpi.label}
                  </CardDescription>
                  <TrendingUp className="h-3.5 w-3.5 text-muted-foreground/50" aria-hidden="true" />
                </div>
                <p className="text-3xl font-bold tracking-tight text-foreground tabular-nums">{kpi.value}</p>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm text-muted-foreground">{kpi.helper}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* AI Panels */}
      {role === "teacher"                             && <TeacherBriefPanel />}
      {(role === "student" || role === "parent")      && <StudyPlannerPanel />}

      {/* Super Admin — Schools */}
      {role === "super_admin" && schools.length > 0 && (
        <section>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
            Registered Schools
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {schools.map((school) => (
              <Card key={school.id} className="card-interactive hover:border-primary/30">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-sm">{school.name}</CardTitle>
                    <Badge variant={school.isActive ? "success" : "secondary"}>
                      {school.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  {school.nameBn && (
                    <CardDescription className="text-xs">{school.nameBn}</CardDescription>
                  )}
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-xs text-muted-foreground">
                    Code:{" "}
                    <span className="font-mono font-semibold text-foreground">{school.code}</span>
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Quick Access Modules */}
      {modules.length > 0 && (
        <section>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
            Quick Access
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {modules.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} className="group">
                  <Card className="h-full card-interactive group-hover:border-primary/40">
                    <CardHeader className="p-5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-all duration-150 group-hover:bg-primary group-hover:text-primary-foreground group-hover:shadow-sm group-hover:shadow-primary/25">
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <CardTitle className="text-sm">{item.label}</CardTitle>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-all duration-150 group-hover:translate-x-1 group-hover:text-primary" />
                      </div>
                    </CardHeader>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
