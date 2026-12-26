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

const CORE_HIGHLIGHTS = [
  {
    icon: NotebookPen,
    title: "Daily Digital Diary",
    description: "Teachers publish classwork, notes, and assignments. Students submit and parents monitor in real-time.",
    color: "text-violet-600 bg-violet-50 dark:bg-violet-950/40",
  },
  {
    icon: CalendarCheck,
    title: "Attendance & Leave",
    description: "Class-wise daily attendance with zero-duplicate enforcement and student leave workflows.",
    color: "text-blue-600 bg-blue-50 dark:bg-blue-950/40",
  },
  {
    icon: GraduationCap,
    title: "Exams & Grading",
    description: "Flexible grading policies, automated GPA, report cards, and controlled result publication.",
    color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40",
  },
  {
    icon: ShieldCheck,
    title: "RBAC Isolation",
    description: "Server-enforced role-based access across 10 roles. Parents only see their own children.",
    color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40",
  },
];

const ACTIVE_ROLES: Array<{ key: UserRole; icon: LucideIcon; color: string }> = [
  { key: "super_admin",  icon: Shield,       color: "text-purple-600 bg-purple-50 dark:bg-purple-950/40 group-hover:bg-purple-600 group-hover:text-white" },
  { key: "school_admin", icon: Building2,    color: "text-blue-600 bg-blue-50 dark:bg-blue-950/40 group-hover:bg-blue-600 group-hover:text-white" },
  { key: "teacher",      icon: BookOpen,     color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 group-hover:bg-indigo-600 group-hover:text-white" },
  { key: "accountant",   icon: Wallet,       color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 group-hover:bg-emerald-600 group-hover:text-white" },
  { key: "parent",       icon: Users,        color: "text-orange-600 bg-orange-50 dark:bg-orange-950/40 group-hover:bg-orange-600 group-hover:text-white" },
  { key: "student",      icon: GraduationCap, color: "text-pink-600 bg-pink-50 dark:bg-pink-950/40 group-hover:bg-pink-600 group-hover:text-white" },
];

const PLATFORM_STATS = [
  { label: "Role Portals",        value: "6 Active" },
  { label: "Diary & Attendance",  value: "Zero-Duplicate" },
  { label: "Fee Ledger",          value: "Integer Paisa" },
  { label: "AI Assistants",       value: "Bounded" },
];

async function HeaderAuthButton() {
  const session = await getOptionalSession();
  const href    = session ? ROLE_HOME_PATH[session.role] : "/login";
  const label   = session ? "Dashboard" : "Sign In";
  return (
    <Link
      href={href}
      className="group inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm shadow-primary/25 ring-1 ring-inset ring-white/15 transition-all duration-150 hover:bg-primary/90 hover:shadow-md active:scale-[0.97]"
    >
      {label}
      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

async function HeroPrimaryButton() {
  const session = await getOptionalSession();
  const href    = session ? ROLE_HOME_PATH[session.role] : "/login";
  const label   = session ? "Open My Dashboard" : "Open Login Portal";
  return (
    <Link
      href={href}
      className="group inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/25 ring-1 ring-inset ring-white/15 transition-all duration-150 hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/30 active:scale-[0.97]"
    >
      {label}
      <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
    </Link>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-mesh">

      {/* ── Header ── */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/30">
              <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-foreground">School Diary</span>
              <span className="ml-2 hidden rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-block">
                Bangladesh Edition
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Suspense fallback={
              <Link href="/login" className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
                Sign In <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }>
              <HeaderAuthButton />
            </Suspense>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">

        {/* ── Hero ── */}
        <section className="grid items-center gap-10 py-16 lg:grid-cols-12 lg:py-24">
          <div className="animate-fade-up space-y-6 lg:col-span-7">
            <div>
              <Badge variant="default" className="mb-4 gap-1.5 py-1 px-3">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                </span>
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Smart School Management Platform
              </Badge>
              <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[3.2rem] lg:leading-[1.1]">
                One unified{" "}
                <span className="gradient-text">digital diary</span>{" "}
                &amp; school workspace
              </h1>
            </div>
            <p className="max-w-xl text-lg text-muted-foreground leading-relaxed">
              Built for Bangladeshi schools — BDT&nbsp;(৳) billing, Asia/Dhaka scheduling, configurable grading, and dedicated portals for every role.
            </p>
            <div className="flex flex-wrap gap-3">
              <Suspense fallback={
                <Link href="/login" className="group inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/25 hover:bg-primary/90">
                  Open Login Portal <ArrowRight className="h-4 w-4" />
                </Link>
              }>
                <HeroPrimaryButton />
              </Suspense>
              <a
                href="#portals"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-medium text-foreground shadow-xs transition-all duration-150 hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-[0.97]"
              >
                Explore Portals
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Multi-School Isolation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-primary" />
                Server-Enforced RBAC
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-primary" />
                AI Assistants
              </span>
            </div>
          </div>

          {/* Platform stats card */}
          <div className="animate-fade-up stagger-2 lg:col-span-5">
            <div className="rounded-2xl border border-border bg-card shadow-xl overflow-hidden">
              <div className="flex items-center justify-between border-b border-border bg-secondary/40 px-5 py-4">
                <div>
                  <p className="text-sm font-semibold text-foreground">Live Platform</p>
                  <p className="text-xs text-muted-foreground">MongoDB Atlas · Asia/Dhaka · BDT ৳</p>
                </div>
                <Badge variant="success">Production Ready</Badge>
              </div>
              <div className="p-5 space-y-2.5">
                {PLATFORM_STATS.map((stat) => (
                  <div
                    key={stat.label}
                    className="flex items-center justify-between rounded-xl border border-border bg-secondary/30 px-4 py-3 text-sm"
                  >
                    <span className="font-medium text-foreground">{stat.label}</span>
                    <span className="font-mono text-xs font-semibold text-primary">{stat.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Feature Highlights ── */}
        <section className="py-10">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Everything a school needs
            </h2>
            <p className="mt-2 text-muted-foreground">
              Purpose-built features for Bangladeshi schools
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_HIGHLIGHTS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className={`animate-fade-up stagger-${idx + 1} group rounded-2xl border border-border bg-card p-6 shadow-sm transition-all duration-200 card-interactive hover:border-primary/30`}
                >
                  <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${item.color} transition-all duration-150`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mb-2 text-sm font-semibold text-foreground">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Role Portals ── */}
        <section id="portals" className="scroll-mt-20 py-10">
          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Role Portals</h2>
            <p className="mt-1.5 text-muted-foreground">
              Sign in with your school credentials to access your isolated workspace.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ACTIVE_ROLES.map(({ key: roleKey, icon: RoleIcon, color }) => {
              const meta = ROLE_METADATA[roleKey];
              return (
                <Link key={roleKey} href={`/login?portal=${roleKey}`} className="group">
                  <div className="h-full rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-200 card-interactive group-hover:border-primary/40">
                    <div className="mb-3 flex items-center justify-between">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200 ${color}`}>
                        <RoleIcon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-secondary/50 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors group-hover:border-primary/40 group-hover:text-primary">
                        Open
                        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-foreground">{meta.label}</h3>
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{meta.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

      </main>

      {/* ── Footer ── */}
      <footer className="mt-8 border-t border-border bg-card/60">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-bold text-foreground">School Diary</span>
            <span className="text-border">·</span>
            <span>© 2026</span>
            <span className="text-border">·</span>
            <a
              href="https://github.com/coderalif/School-Diary"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
            >
              Source Code
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-secondary/50 px-3 py-1.5">
            <Code2 className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold text-foreground">Alif (@coderalif)</span>
            <span className="text-border">|</span>
            <a
              href="mailto:mdalifhosen876@gmail.com"
              className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
            >
              <Mail className="h-3 w-3" />
              <span className="hidden sm:inline">mdalifhosen876@gmail.com</span>
              <span className="sm:hidden">Email</span>
            </a>
            <a
              href="https://github.com/coderalif"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
            >
              GitHub <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
