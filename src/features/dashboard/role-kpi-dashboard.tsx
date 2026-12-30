"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, CalendarDays, CheckCircle2, GraduationCap, TrendingUp, UserCheck, Wallet } from "lucide-react";
import { formatBDTFromPaisa, formatDateBD } from "@/lib/utils";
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
    { label: "Manage Routine", href: "/admin/routine" },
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

interface AttendanceTrendPoint {
  dateKey: string;
  present: number;
  late: number;
  absent: number;
  excused: number;
  total: number;
  rate: number;
}

interface BillingBreakdown {
  billedPaisa: number;
  collectedPaisa: number;
  duePaisa: number;
  paidCount: number;
  partialCount: number;
  unpaidCount: number;
  pendingApprovalCount: number;
}

interface LinkedStudentSummary {
  id: string;
  studentId: string;
  name: string;
  nameBn?: string;
  status?: string;
  className?: string;
  sectionName?: string;
  rollNo?: number;
  todayAttendance?: string | null;
}

interface UpcomingScheduleItem {
  title: string;
  startDate: string;
  endDate: string;
  daysLeft: number;
}

interface DashboardAnalytics {
  attendanceTrend?: AttendanceTrendPoint[];
  billingBreakdown?: BillingBreakdown;
  linkedStudents?: LinkedStudentSummary[];
  nextExam?: UpcomingScheduleItem | null;
  nextHoliday?: UpcomingScheduleItem | null;
}

export function RoleKpiDashboard({ role }: { role: UserRole }) {
  const meta    = ROLE_METADATA[role];
  const modules = ROLE_NAV_ITEMS[role].filter((item) => item.href !== meta.dashboardPath);

  const [kpis,      setKpis]      = React.useState<KpiItem[]>([]);
  const [schools,   setSchools]   = React.useState<PlatformSchoolItem[]>([]);
  const [analytics, setAnalytics] = React.useState<DashboardAnalytics>({});
  const [isLoading, setIsLoading] = React.useState(true);
  const [error,     setError]     = React.useState<string | null>(null);

  const loadOverview = React.useCallback(async () => {
    const res  = await fetch("/api/v1/dashboard/overview");
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load dashboard metrics.");
    return {
      kpis:      (json.data?.kpis      ?? []) as KpiItem[],
      schools:   (json.data?.schools   ?? []) as PlatformSchoolItem[],
      analytics: (json.data?.analytics ?? {}) as DashboardAnalytics,
    };
  }, []);

  const reload = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await loadOverview();
      setKpis(data.kpis);
      setSchools(data.schools);
      setAnalytics(data.analytics);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setIsLoading(false);
    }
  }, [loadOverview]);

  React.useEffect(() => {
    let active = true;
    loadOverview()
      .then((data) => {
        if (active) {
          setKpis(data.kpis);
          setSchools(data.schools);
          setAnalytics(data.analytics);
        }
      })
      .catch((err)  => { if (active) setError(err instanceof Error ? err.message : "Failed to load dashboard."); })
      .finally(()   => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [loadOverview]);

  const trend = analytics.attendanceTrend ?? [];
  const billing = analytics.billingBreakdown;
  const collectionPct =
    billing && billing.billedPaisa > 0
      ? Math.min(100, Math.round((billing.collectedPaisa / billing.billedPaisa) * 100))
      : 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title={`${meta.label} Dashboard`}
        description={meta.description}
        breadcrumbs={[{ label: "Home", href: "/?home=1" }, { label: meta.label }]}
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
        <div className="space-y-6">
          {/* Linked Child / Student Active Status (Parent & Student) */}
          {(role === "parent" || role === "student") && (
            (analytics.linkedStudents?.length ?? 0) > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {analytics.linkedStudents!.map((st) => {
                  const isActive = st.status === "ACTIVE";
                  const todayVariant =
                    st.todayAttendance === "PRESENT"
                      ? "success"
                      : st.todayAttendance === "LATE"
                        ? "warning"
                        : st.todayAttendance === "ABSENT"
                          ? "destructive"
                          : "outline";
                  return (
                    <Card key={st.id} className="border-border bg-card">
                      <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <UserCheck className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-bold text-foreground">{st.name}</p>
                              {st.nameBn && (
                                <span className="text-xs text-muted-foreground">({st.nameBn})</span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                              ID: <span className="font-mono font-medium text-foreground">{st.studentId}</span>
                              {st.className && (
                                <>
                                  {" · "}
                                  {st.className}
                                  {st.sectionName ? ` (${st.sectionName})` : ""}
                                </>
                              )}
                              {st.rollNo !== undefined && ` · Roll ${st.rollNo}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={isActive ? "success" : "secondary"} className="gap-1">
                            {isActive && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                            {st.status ?? "ACTIVE"}
                          </Badge>
                          <Badge variant={todayVariant}>
                            {st.todayAttendance
                              ? `Today: ${st.todayAttendance}`
                              : "Today: Not Marked"}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : role === "parent" ? (
              <Card className="border-amber-500/30 bg-amber-500/[0.05]">
                <CardContent className="p-4 text-sm text-muted-foreground">
                  <strong className="text-foreground">No linked child found yet.</strong>{" "}
                  Ask your School Admin to link your child&apos;s Student ID under{" "}
                  <span className="font-medium text-foreground">Admin → Students → Guardians</span>.
                </CardContent>
              </Card>
            ) : null
          )}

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

          {/* Real-Data SVG Analytics Row */}
          {(trend.length > 0 || billing) && (
            <div className="grid gap-4 lg:grid-cols-2">
              {trend.length > 0 && (() => {
                const latest = trend[trend.length - 1];
                const prev = trend.length > 1 ? trend[trend.length - 2] : null;
                const delta = prev ? latest.rate - prev.rate : 0;
                const chartW = Math.max(280, trend.length * 46);
                const chartH = 128;
                return (
                  <Card>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
                          <CardTitle className="text-base">Recent Attendance Trend</CardTitle>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {prev && (
                            <Badge variant={delta >= 0 ? "success" : "warning"} className="tabular-nums">
                              {delta >= 0 ? `+${delta}%` : `${delta}%`} vs prev
                            </Badge>
                          )}
                          <Badge variant="outline" className="tabular-nums">
                            {trend.length} {trend.length === 1 ? "day" : "days"}
                          </Badge>
                        </div>
                      </div>
                      <CardDescription>Daily roll-call rate across recent recorded dates</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="w-full overflow-x-auto">
                        <svg
                          viewBox={`0 0 ${chartW} ${chartH + 24}`}
                          className="h-40 w-full"
                          role="img"
                          aria-label="Attendance percentage trend bar chart"
                        >
                          {[25, 50, 75, 100].map((pct) => {
                            const y = chartH - (pct / 100) * (chartH - 12);
                            return (
                              <g key={pct}>
                                <line
                                  x1={0}
                                  y1={y}
                                  x2={chartW}
                                  y2={y}
                                  stroke="currentColor"
                                  strokeOpacity={0.1}
                                  strokeDasharray="3 3"
                                />
                              </g>
                            );
                          })}
                          {trend.map((pt, i) => {
                            const colW = chartW / trend.length;
                            const barW = Math.min(28, colW * 0.52);
                            const barH = Math.max(4, (pt.rate / 100) * (chartH - 16));
                            const x = i * colW + (colW - barW) / 2;
                            const y = chartH - barH;
                            const shortDay = pt.dateKey.slice(5);
                            return (
                              <g key={pt.dateKey}>
                                <title>
                                  {formatDateBD(pt.dateKey)}: {pt.present + pt.late}/{pt.total} present ({pt.rate}%)
                                </title>
                                <rect
                                  x={x}
                                  y={y}
                                  width={barW}
                                  height={barH}
                                  rx={5}
                                  className="fill-primary"
                                  opacity={i === trend.length - 1 ? 1 : 0.72}
                                />
                                <text
                                  x={x + barW / 2}
                                  y={Math.max(10, y - 5)}
                                  textAnchor="middle"
                                  className="fill-foreground text-[10px] font-semibold"
                                >
                                  {pt.rate}%
                                </text>
                                <text
                                  x={x + barW / 2}
                                  y={chartH + 16}
                                  textAnchor="middle"
                                  className="fill-muted-foreground text-[10px]"
                                >
                                  {shortDay}
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                      </div>
                    </CardContent>
                  </Card>
                );
              })()}

              {billing && (() => {
                const radius = 36;
                const circumference = 2 * Math.PI * radius;
                const strokeOffset = circumference - (collectionPct / 100) * circumference;
                return (
                  <Card>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Wallet className="h-4 w-4 text-primary" aria-hidden="true" />
                          <CardTitle className="text-base">BDT Fee Collection Summary</CardTitle>
                        </div>
                        <Badge variant={collectionPct >= 80 ? "success" : "warning"} className="tabular-nums">
                          {collectionPct}% Collected
                        </Badge>
                      </div>
                      <CardDescription>Tuition &amp; fee collection across active invoices</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center gap-5">
                        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                          <svg viewBox="0 0 96 96" className="h-24 w-24 -rotate-90" aria-hidden="true">
                            <circle
                              cx="48"
                              cy="48"
                              r={radius}
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="9"
                              className="text-secondary"
                            />
                            <circle
                              cx="48"
                              cy="48"
                              r={radius}
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="9"
                              strokeLinecap="round"
                              strokeDasharray={circumference}
                              strokeDashoffset={strokeOffset}
                              className="text-emerald-500 transition-all duration-500"
                            />
                          </svg>
                          <span className="absolute text-sm font-bold text-foreground tabular-nums">
                            {collectionPct}%
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5 text-sm tabular-nums">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground">Collected</span>
                            <span className="font-semibold text-foreground">{formatBDTFromPaisa(billing.collectedPaisa)}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground">Outstanding</span>
                            <span className="font-semibold text-foreground">{formatBDTFromPaisa(billing.duePaisa)}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2 border-t border-border pt-1.5 text-xs">
                            <span className="text-muted-foreground">Total Billed</span>
                            <span className="font-medium text-foreground">{formatBDTFromPaisa(billing.billedPaisa)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-xl border border-border bg-secondary/40 px-3 py-2.5">
                          <p className="text-[11px] text-muted-foreground">Paid</p>
                          <p className="text-base font-bold text-foreground tabular-nums">{billing.paidCount}</p>
                        </div>
                        <div className="rounded-xl border border-border bg-secondary/40 px-3 py-2.5">
                          <p className="text-[11px] text-muted-foreground">Partial</p>
                          <p className="text-base font-bold text-foreground tabular-nums">{billing.partialCount}</p>
                        </div>
                        <div className="rounded-xl border border-border bg-secondary/40 px-3 py-2.5">
                          <p className="text-[11px] text-muted-foreground">Unpaid</p>
                          <p className="text-base font-bold text-foreground tabular-nums">{billing.unpaidCount}</p>
                        </div>
                        <div className="rounded-xl border border-border bg-secondary/40 px-3 py-2.5">
                          <p className="text-[11px] text-muted-foreground">Pending</p>
                          <p className="text-base font-bold text-foreground tabular-nums">{billing.pendingApprovalCount}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* Real-Data Upcoming Exam & Holiday Strip (Student & Parent) */}
      {(analytics.nextExam || analytics.nextHoliday) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {analytics.nextExam && (
            <Card className="border-primary/25 bg-primary/[0.03]">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    Upcoming Exam
                  </span>
                  <Badge variant="default" className="tabular-nums">
                    {analytics.nextExam.daysLeft === 0
                      ? "In Progress / Today"
                      : `In ${analytics.nextExam.daysLeft} day${analytics.nextExam.daysLeft === 1 ? "" : "s"}`}
                  </Badge>
                </div>
                <CardTitle className="text-base">{analytics.nextExam.title}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 text-xs text-muted-foreground tabular-nums">
                {formatDateBD(analytics.nextExam.startDate)} – {formatDateBD(analytics.nextExam.endDate)}
              </CardContent>
            </Card>
          )}
          {analytics.nextHoliday && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    Next Holiday
                  </span>
                  <Badge variant="outline" className="tabular-nums">
                    {analytics.nextHoliday.daysLeft === 0
                      ? "Today"
                      : `In ${analytics.nextHoliday.daysLeft} day${analytics.nextHoliday.daysLeft === 1 ? "" : "s"}`}
                  </Badge>
                </div>
                <CardTitle className="text-base">{analytics.nextHoliday.title}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 text-xs text-muted-foreground tabular-nums">
                {formatDateBD(analytics.nextHoliday.startDate)} – {formatDateBD(analytics.nextHoliday.endDate)}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* EJP-14 Bounded AI Agent Panels */}
      {(role === "teacher" || role === "school_admin") && <TeacherBriefPanel />}
      {(role === "student" || role === "parent") && (
        <StudyPlannerPanel linkedStudents={analytics.linkedStudents} />
      )}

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
