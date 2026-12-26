import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Code2,
  ExternalLink,
  GraduationCap,
  Lock,
  Mail,
  NotebookPen,
  Shield,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { getOptionalSession } from "@/modules/identity/policy";
import { ROLE_HOME_PATH } from "@/modules/identity/service";
import { ROLE_METADATA, type UserRole } from "@/types/roles";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const CORE_HIGHLIGHTS = [
  {
    icon: NotebookPen,
    title: "Daily Digital Diary & Homework",
    description:
      "Teachers publish classwork, lesson notes, and assignments; students submit work and parents monitor progress.",
  },
  {
    icon: CalendarCheck,
    title: "Attendance & Leave Workflow",
    description:
      "Class-wise daily attendance with duplicate prevention plus student and teacher leave applications.",
  },
  {
    icon: GraduationCap,
    title: "Configurable Exams & Grading",
    description:
      "Flexible grading policies, automated GPA calculation, report cards, and controlled result publication.",
  },
  {
    icon: ShieldCheck,
    title: "Strict Role & Parent Isolation",
    description:
      "Server-enforced RBAC across 10 roles ensuring parents only access their own linked children's records.",
  },
];

const ACTIVE_V1_ROLES: Array<{ key: UserRole; icon: LucideIcon }> = [
  { key: "super_admin", icon: Shield },
  { key: "school_admin", icon: Building2 },
  { key: "teacher", icon: BookOpen },
  { key: "accountant", icon: Wallet },
  { key: "parent", icon: Users },
  { key: "student", icon: GraduationCap },
];

async function HeaderAuthButton() {
  const session = await getOptionalSession();
  const href = session ? ROLE_HOME_PATH[session.role] : "/login";
  const label = session ? "Dashboard" : "Sign In";

  return (
    <Link
      href={href}
      className="group inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/20 ring-1 ring-inset ring-white/15 transition-all duration-150 hover:bg-primary/92 hover:shadow-md active:scale-[0.985]"
    >
      {label}
      <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

async function HeroPrimaryButton() {
  const session = await getOptionalSession();
  const href = session ? ROLE_HOME_PATH[session.role] : "/login";
  const label = session ? "Open My Dashboard" : "Open Login Portal";

  return (
    <Link
      href={href}
      className="group inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 ring-1 ring-inset ring-white/15 transition-all duration-150 hover:bg-primary/92 hover:shadow-md hover:shadow-primary/30 active:scale-[0.985]"
    >
      {label}
      <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
    </Link>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="text-base font-semibold tracking-tight">School Diary</span>
              <span className="ml-2 hidden rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-block">
                Bangladesh Edition
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Suspense
              fallback={
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Sign In
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              }
            >
              <HeaderAuthButton />
            </Suspense>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <section className="grid items-center gap-8 lg:grid-cols-12 animate-fade-in">
          <div className="space-y-5 lg:col-span-7">
            <Badge variant="default" className="gap-2">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-foreground/80 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-foreground" />
              </span>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Smart School Management &amp; Digital Diary Platform
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
              One unified digital diary &amp; school management workspace.
            </h1>
            <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
              Built for Bangladeshi schools with BDT (&#2547;) billing, Asia/Dhaka scheduling, configurable
              grading policies, and dedicated portals for administrators, teachers, students,
              parents, and accountants.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Suspense
                fallback={
                  <Link
                    href="/login"
                    className="group inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 ring-1 ring-inset ring-white/15 transition-all duration-150 hover:bg-primary/92"
                  >
                    Open Login Portal
                    <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
                  </Link>
                }
              >
                <HeroPrimaryButton />
              </Suspense>
              <a
                href="#portals"
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground shadow-2xs transition-all duration-150 hover:border-primary/40 hover:bg-secondary/60 active:scale-[0.985]"
              >
                Explore Role Portals
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                Strict Multi-School Isolation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Server-Enforced RBAC
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Bounded AI Assistants
              </span>
            </div>
          </div>

          <Card className="lg:col-span-5 border-border/90 bg-card/90 shadow-md">
            <CardHeader className="border-b border-border/70 pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Live Platform Architecture</CardTitle>
                <Badge variant="success">Production Ready</Badge>
              </div>
              <CardDescription className="text-xs">
                Real-time MongoDB Atlas &bull; Asia/Dhaka &bull; BDT (&#2547;)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-border/80 bg-secondary/40 px-3 py-2.5">
                <span className="font-medium text-foreground">Role-Isolated Portals</span>
                <span className="font-mono text-primary">6 Active Roles</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border/80 bg-secondary/40 px-3 py-2.5">
                <span className="font-medium text-foreground">Daily Diary &amp; Attendance</span>
                <span className="font-mono text-emerald-500">Zero-Duplicate</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border/80 bg-secondary/40 px-3 py-2.5">
                <span className="font-medium text-foreground">Exams &amp; BDT Fee Ledger</span>
                <span className="font-mono text-foreground">Integer Paisa</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border/80 bg-secondary/40 px-3 py-2.5">
                <span className="font-medium text-foreground">AI Classroom &amp; Study Briefs</span>
                <span className="font-mono text-primary">OpenRouter + Fallback</span>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CORE_HIGHLIGHTS.map((item, idx) => {
            const Icon = item.icon;
            const staggerClass = `stagger-${Math.min(idx + 1, 4)}`;
            return (
              <Card
                key={item.title}
                className={`group animate-fade-in ${staggerClass} card-interactive hover:border-primary/40 hover:shadow-md`}
              >
                <CardHeader className="pb-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary transition-colors duration-150 group-hover:bg-primary/15">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="pt-2">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </section>

        <section id="portals" className="mt-14 scroll-mt-20">
          <div className="mb-5">
            <h2 className="text-xl font-semibold tracking-tight">Role Portals</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Sign in with your school credentials to access your role-isolated workspace.
            </p>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {ACTIVE_V1_ROLES.map(({ key: roleKey, icon: RoleIcon }) => {
              const meta = ROLE_METADATA[roleKey];
              return (
                <Link key={roleKey} href={`/login?portal=${roleKey}`} className="group">
                  <Card className="h-full card-interactive group-hover:border-primary/50 group-hover:shadow-md">
                    <CardHeader className="p-4">
                      <div className="mb-2 flex items-center justify-between">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                          <RoleIcon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors group-hover:border-primary/40 group-hover:text-primary">
                          Open
                          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </span>
                      </div>
                      <CardTitle className="text-sm">{meta.label}</CardTitle>
                      <CardDescription className="text-xs leading-relaxed">
                        {meta.description}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="mt-14 border-t border-border bg-card/60">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-7 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="text-sm font-semibold text-foreground">School Diary</span>
              <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium">
                Bangladesh Edition
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <span>&copy; 2026 School Diary</span>
              <span>&middot;</span>
              <a
                href="https://github.com/coderalif/School-Diary"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
              >
                Source Code
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="w-full rounded-lg border border-border bg-background/70 px-4 py-3 sm:w-auto">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-primary" aria-hidden="true" />
              <span className="font-semibold text-foreground">Alif (@coderalif)</span>
              <span className="text-[11px] text-muted-foreground">
                &middot; Full-Stack Web Developer
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <a
                href="mailto:mdalifhosen876@gmail.com"
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] text-foreground transition-colors hover:border-primary/50 hover:text-primary"
              >
                <Mail className="h-3 w-3" aria-hidden="true" />
                mdalifhosen876@gmail.com
              </a>
              <a
                href="https://github.com/coderalif"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] text-foreground transition-colors hover:border-primary/50 hover:text-primary"
              >
                GitHub
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
