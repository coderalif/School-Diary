import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Code2,
  ExternalLink,
  GraduationCap,
  Mail,
  NotebookPen,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getOptionalSession } from "@/modules/identity/policy";
import { ROLE_HOME_PATH } from "@/modules/identity/service";
import { ROLE_METADATA } from "@/types/roles";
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

const ACTIVE_V1_ROLES = [
  "super_admin",
  "school_admin",
  "teacher",
  "accountant",
  "parent",
  "student",
] as const;

async function HeaderAuthButton() {
  const session = await getOptionalSession();
  const href = session ? ROLE_HOME_PATH[session.role] : "/login";
  const label = session ? "Dashboard" : "Sign In";

  return (
    <Link
      href={href}
      className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
    >
      {label}
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
      className="group inline-flex h-10 items-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-all duration-200 hover:bg-primary/90 hover:shadow-md active:scale-[0.98]"
    >
      {label}
      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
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
        <section className="max-w-3xl space-y-4 animate-fade-in">
          <Badge variant="default" className="gap-2">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-foreground/80 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-foreground" />
            </span>
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Smart School Management & Digital Diary Platform
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            One unified digital diary &amp; school management workspace.
          </h1>
          <p className="text-base text-muted-foreground sm:text-lg">
            Built for Bangladeshi schools with BDT (৳) billing, Asia/Dhaka scheduling, configurable
            grading policies, and dedicated portals for administrators, teachers, students,
            parents, and activity coordinators.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Suspense
              fallback={
                <Link
                  href="/login"
                  className="group inline-flex h-10 items-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-all duration-200 hover:bg-primary/90 hover:shadow-md active:scale-[0.98]"
                >
                  Open Login Portal
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              }
            >
              <HeroPrimaryButton />
            </Suspense>
            <a
              href="#portals"
              className="inline-flex h-10 items-center gap-2 rounded-md border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
            >
              Explore Role Portals
            </a>
          </div>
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

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ACTIVE_V1_ROLES.map((roleKey) => {
              const meta = ROLE_METADATA[roleKey];
              return (
                <Link key={roleKey} href={`/login?portal=${roleKey}`} className="group">
                  <Card className="h-full card-interactive group-hover:border-primary/50 group-hover:shadow-md">
                    <CardHeader className="p-4">
                      <CardTitle className="flex items-center justify-between text-sm">
                        <span>{meta.label}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </CardTitle>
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

      <footer className="mt-16 border-t border-border bg-card/70">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {/* Brand & Product */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="text-sm font-semibold tracking-tight text-foreground">
                  School Diary
                </span>
                <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Bangladesh Edition
                </span>
              </div>
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                Multi-tenant school management, digital student diary, attendance, exams, and BDT billing platform.
              </p>
            </div>

            {/* Platform Links */}
            <div className="space-y-2.5 text-xs">
              <p className="font-semibold uppercase tracking-wider text-muted-foreground">
                Platform
              </p>
              <ul className="space-y-2 text-muted-foreground">
                <li>
                  <Link href="/login" className="transition-colors hover:text-foreground">
                    Account Login
                  </Link>
                </li>
                <li>
                  <a href="#portals" className="transition-colors hover:text-foreground">
                    Role Portals
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/coderalif/School-Diary"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
                  >
                    Source Repository
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>

            {/* Developer & Contact */}
            <div className="space-y-2.5 text-xs">
              <p className="font-semibold uppercase tracking-wider text-muted-foreground">
                Developer
              </p>
              <div className="rounded-lg border border-border bg-background/60 p-3.5">
                <div className="flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="font-semibold text-foreground">Alif (@coderalif)</span>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Full-Stack Web Developer
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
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
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-border/70 pt-5 text-[11px] text-muted-foreground sm:flex-row sm:items-center">
            <span>
              &copy; 2026 School Diary. Engineered by Alif (@coderalif).
            </span>
            <span>Region: Bangladesh (Asia/Dhaka • BDT ৳)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
