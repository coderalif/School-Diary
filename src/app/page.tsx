import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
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
  Receipt,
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
import { ProductShowcase } from "@/components/home/product-showcase";

/* ─────────────────────────────────────────────────────────
   Static data
───────────────────────────────────────────────────────── */
const FEATURES = [
  {
    icon: NotebookPen,
    title: "Digital Diary & Homework",
    description:
      "Teachers publish daily classwork and assignments once per section. Students and parents track every subject clearly by date.",
  },
  {
    icon: CalendarCheck,
    title: "Morning & Day Shift Attendance",
    description:
      "Class-wise daily attendance aligned to Bangladeshi school shifts and Asia/Dhaka dates with approved leave tracking.",
  },
  {
    icon: GraduationCap,
    title: "Exams, Grading & GPA 5.00",
    description:
      "Configurable grading scale, bulk mark entry, automated GPA calculation, and print-ready official report cards.",
  },
  {
    icon: Receipt,
    title: "BDT Fee Ledger & Receipts",
    description:
      "Integer-paisa tuition billing, fee structures, accountant payment approvals, and printable official BDT (৳) receipts.",
  },
];

const ROLES: Array<{ key: UserRole; icon: LucideIcon }> = [
  { key: "school_admin", icon: Building2 },
  { key: "teacher", icon: BookOpen },
  { key: "accountant", icon: Wallet },
  { key: "parent", icon: Users },
  { key: "student", icon: GraduationCap },
  { key: "super_admin", icon: Shield },
];

const STATS = [
  { value: "Class 1–12", label: "Bangla & English Medium" },
  { value: "BDT ৳", label: "Tuition & Fee Receipts" },
  { value: "GPA 5.00", label: "Grading & Transcripts" },
  { value: "Morning & Day", label: "Shift-Aware Routines" },
];

/* ─────────────────────────────────────────────────────────
   Server components
───────────────────────────────────────────────────────── */
async function NavCTA() {
  const session = await getOptionalSession();
  const href = session ? ROLE_HOME_PATH[session.role] : "/login";
  const label = session ? "Dashboard" : "Sign in";
  return (
    <Link
      href={href}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-85 active:scale-95"
    >
      {label} <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  );
}

async function HeroCTA() {
  const session = await getOptionalSession();
  const href = session ? ROLE_HOME_PATH[session.role] : "/login";
  const label = session ? "Open Dashboard" : "Get Started Free";
  return (
    <Link
      href={href}
      className="group inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-150 hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/30 active:scale-[0.98]"
    >
      {label}
      <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
    </Link>
  );
}

async function SessionRedirectGate({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ home?: string }>;
}) {
  const [session, params] = await Promise.all([
    getOptionalSession(),
    searchParamsPromise,
  ]);
  // why: Signed-in users opening the root URL should land directly in their workspace unless ?home=1 is requested.
  if (session && params.home !== "1") {
    redirect(ROLE_HOME_PATH[session.role]);
  }
  return null;
}

/* ─────────────────────────────────────────────────────────
   Page
───────────────────────────────────────────────────────── */
export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ home?: string }>;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Suspense fallback={null}>
        <SessionRedirectGate searchParamsPromise={searchParams} />
      </Suspense>

      {/* ── Navbar ── */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <BookOpen className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-tight text-foreground">
              School Diary
            </span>
            <span className="hidden rounded-md border border-border bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline">
              Bangladesh Edition
            </span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            <a
              href="#features"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Modules
            </a>
            <a
              href="#preview"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Live Preview
            </a>
            <a
              href="#portals"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Role Portals
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Suspense
              fallback={
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-4 text-sm font-semibold text-background hover:opacity-85"
                >
                  Sign in <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              <NavCTA />
            </Suspense>
          </div>
        </div>
      </header>

      <main>
        {/* ── Modern Split Hero ── */}
        <section className="hero-surface relative overflow-hidden border-b border-border">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
            {/* Left: Editorial Copy */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>Session 2026 · Built for Bangladeshi Schools</span>
              </div>

              <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:leading-[1.08]">
                The modern workspace for{" "}
                <span className="gradient-text">Bangladeshi schools</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Manage daily class diaries, shift attendance, GPA 5.00 report cards, BDT tuition ledgers, and{" "}
                <strong className="font-semibold text-foreground">Schoora AI</strong>{" "}
                — connecting teachers, parents, students, and school administration in one secure system.
              </p>

              {/* CTAs */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Suspense
                  fallback={
                    <Link
                      href="/login"
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90"
                    >
                      Get Started Free <ArrowRight className="h-4 w-4" />
                    </Link>
                  }
                >
                  <HeroCTA />
                </Suspense>
                <a
                  href="#preview"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary active:scale-[0.98]"
                >
                  Explore Live Preview
                </a>
              </div>

              {/* Trust Strip */}
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                {[
                  { icon: CheckCircle2, text: "Bangla & English Medium" },
                  { icon: Lock, text: "Private Parent & Student Access" },
                  { icon: ShieldCheck, text: "Multi-School Isolation" },
                ].map(({ icon: Icon, text }) => (
                  <span key={text} className="inline-flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5 text-primary" />
                    {text}
                  </span>
                ))}
              </div>
            </div>

            {/* Right: Live School Pulse + Schoora AI Snapshot */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
                {/* Window Bar */}
                <div className="flex items-center justify-between border-b border-border bg-secondary/50 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                    <span className="ml-2 text-xs font-semibold text-foreground">
                      Dhaka Ideal Model School
                    </span>
                  </div>
                  <span className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    Morning Shift · Asia/Dhaka
                  </span>
                </div>

                <div className="space-y-4 p-5">
                  {/* Live Metrics Row */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl border border-border bg-background p-3">
                      <p className="text-[11px] text-muted-foreground">Attendance</p>
                      <p className="mt-1 text-lg font-bold text-foreground tabular-nums">94.8%</p>
                      <p className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                        All sections marked
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-3">
                      <p className="text-[11px] text-muted-foreground">Fee Ledger</p>
                      <p className="mt-1 text-lg font-bold text-foreground tabular-nums">৳ 4,82,500</p>
                      <p className="text-[10px] font-medium text-primary">
                        Receipts verified
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-3">
                      <p className="text-[11px] text-muted-foreground">Exam Scale</p>
                      <p className="mt-1 text-lg font-bold text-foreground tabular-nums">GPA 5.00</p>
                      <p className="text-[10px] font-medium text-muted-foreground">
                        Auto-graded
                      </p>
                    </div>
                  </div>

                  {/* Embedded Schoora AI Card */}
                  <div className="rounded-xl border border-violet-500/25 bg-gradient-to-br from-blue-500/[0.06] via-violet-500/[0.05] to-transparent p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                          <Sparkles className="h-3.5 w-3.5" />
                        </div>
                        <span className="text-xs font-bold text-foreground">
                          Schoora AI
                        </span>
                        <span className="rounded-full bg-violet-500/12 px-2 py-0.5 text-[10px] font-semibold text-violet-600 dark:text-violet-300">
                          EN / বাংলা / Banglish
                        </span>
                      </div>
                      <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                        Role-Scoped
                      </span>
                    </div>

                    <div className="mt-3 space-y-2 text-xs">
                      <div className="rounded-lg border border-border bg-background px-3 py-2 text-muted-foreground">
                        <span className="font-semibold text-foreground">Query:</span>{" "}
                        &ldquo;Amar ajker homework ki ki?&rdquo;
                      </div>
                      <div className="rounded-lg bg-card px-3 py-2.5 leading-relaxed text-foreground shadow-2xs ring-1 ring-border">
                        Class 8A has 3 updates today: <strong>Mathematics Ex 4.2</strong>,{" "}
                        <strong>বাংলা অধ্যায় ৩</strong>, and{" "}
                        <strong>General Science Plant Cell</strong> — all due tomorrow.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Stats ── */}
        <section className="border-b border-border bg-secondary/40">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-2 divide-x divide-y divide-border md:grid-cols-4 md:divide-y-0">
              {STATS.map(({ value, label }) => (
                <div key={label} className="px-6 py-7 text-center">
                  <p className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    {value}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Bento Features Grid ── */}
        <section id="features" className="scroll-mt-16 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-12 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">
                  Core Modules
                </p>
                <h2 className="text-3xl font-bold tracking-tight text-foreground">
                  Everything a school runs on, unified
                </h2>
              </div>
              <p className="max-w-md text-sm text-muted-foreground">
                Built around Bangladeshi academic sessions, morning/day shifts, GPA 5.00 grading, and BDT tuition accounting.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Featured Schoora AI Bento Banner */}
              <div className="md:col-span-2 rounded-2xl border border-violet-500/25 bg-gradient-to-r from-blue-500/[0.06] via-violet-500/[0.05] to-card p-7">
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                  <div className="max-w-2xl space-y-2">
                    <div className="inline-flex items-center gap-2 rounded-full bg-violet-500/12 px-3 py-1 text-xs font-semibold text-violet-600 dark:text-violet-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Schoora AI · Powered by School Diary
                    </div>
                    <h3 className="text-xl font-bold text-foreground">
                      Ask anything, troubleshoot workflows, and draft notices with human approval
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Role-aware intelligence for Admins, Teachers, Students, Parents, and Accountants — grounded in live school records with step-by-step troubleshooting, study help, and EN / বাংলা / Banglish support.
                    </p>
                  </div>
                  <Link
                    href="/login"
                    className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-85"
                  >
                    Try Schoora AI <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {FEATURES.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-border bg-card p-7 transition-colors hover:border-border-strong"
                >
                  <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-secondary text-foreground">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mb-2 text-base font-semibold text-foreground">
                    {title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Interactive Workspace Preview ── */}
        <section
          id="preview"
          className="scroll-mt-16 border-t border-border bg-secondary/20 py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center">
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">
                Interactive Preview
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-foreground">
                See how daily school workflows look
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
                Switch between diary, attendance, report card, fee ledger, and Schoora AI views.
              </p>
            </div>
            <ProductShowcase />
          </div>
        </section>

        {/* ── Role Portals ── */}
        <section
          id="portals"
          className="scroll-mt-16 border-t border-border bg-secondary/30 py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-12 text-center">
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">
                Portals
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-foreground">
                One platform, six role workspaces
              </h2>
              <p className="mt-3 text-muted-foreground">
                Each role sees only its own tools, schedules, and student records.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ROLES.map(({ key, icon: Icon }) => {
                const meta = ROLE_METADATA[key];
                return (
                  <Link
                    key={key}
                    href={`/login?portal=${key}`}
                    className="group"
                  >
                    <div className="flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-all duration-150 card-interactive group-hover:border-primary/40">
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground transition-all duration-150 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="text-xs font-medium text-muted-foreground transition-colors group-hover:text-primary">
                          Open →
                        </span>
                      </div>
                      <h3 className="mb-1 text-sm font-semibold text-foreground">
                        {meta.label}
                      </h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {meta.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── CTA Banner ── */}
        <section className="border-t border-border py-20">
          <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              Ready to explore School Diary?
            </h2>
            <p className="mt-4 text-muted-foreground">
              Sign in with any role portal to test daily diaries, attendance, report cards, BDT fee management, and Schoora AI.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 active:scale-[0.98]"
              >
                Go to Sign in <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#portals"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
              >
                Explore Role Portals
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-5 w-5 items-center justify-center rounded bg-primary text-primary-foreground">
              <BookOpen className="h-3 w-3" />
            </div>
            <span className="font-semibold text-foreground">School Diary</span>
            <span>· © 2026 · Bangladesh Edition</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="flex items-center gap-1.5">
              <Code2 className="h-3.5 w-3.5" />
              Built by{" "}
              <a
                href="https://github.com/coderalif"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground transition-colors hover:text-primary"
              >
                Alif (@coderalif)
              </a>
            </span>
            <a
              href="mailto:mdalifhosen876@gmail.com"
              className="flex items-center gap-1 transition-colors hover:text-foreground"
            >
              <Mail className="h-3.5 w-3.5" /> Email
            </a>
            <a
              href="https://github.com/coderalif/School-Diary"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 transition-colors hover:text-foreground"
            >
              GitHub <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
