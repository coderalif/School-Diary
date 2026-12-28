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
    icon: ShieldCheck,
    title: "Private, Role-Separated Portals",
    description:
      "Parents see only their own children’s attendance, diaries, results, and BDT tuition receipts — strictly separated per school.",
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
      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-80 active:scale-95"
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
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BookOpen className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-tight text-foreground">
              School Diary
            </span>
            <span className="hidden rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline">
              BD Edition
            </span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            <a
              href="#features"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Features
            </a>
            <a
              href="#preview"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Workspace
            </a>
            <a
              href="#portals"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Portals
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Suspense
              fallback={
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-4 text-sm font-semibold text-background hover:opacity-80"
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
        {/* ── Hero ── */}
        <section className="hero-surface relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[url('/images/hero-campus.jpg')] bg-cover bg-center opacity-[0.22] grayscale-[15%] dark:opacity-[0.14]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/45 via-background/70 to-background"
          />
          <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-24 text-center sm:px-6 lg:pt-28">
            {/* Headline */}
            <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl lg:leading-[1.08]">
              The school management platform{" "}
              <span className="gradient-text">built for Bangladesh</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              Daily class diaries, shift attendance, term report cards, and BDT tuition ledgers — all in one clear workspace for teachers, parents, students, and administrators.
            </p>

            {/* CTAs */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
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
                href="#portals"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary active:scale-[0.98]"
              >
                View Role Portals
              </a>
            </div>

            {/* Trust badges */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-5 text-xs text-muted-foreground">
              {[
                { icon: CheckCircle2, text: "Bangla & English Medium" },
                { icon: Lock, text: "Private Parent & Student Access" },
                { icon: Sparkles, text: "Schoora AI · Role-Aware Assistant" },
              ].map(({ icon: Icon, text }) => (
                <span key={text} className="inline-flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5 text-primary" />
                  {text}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ── Stats ── */}
        <section className="border-y border-border bg-secondary/40">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-2 divide-x divide-y divide-border md:grid-cols-4 md:divide-y-0">
              {STATS.map(({ value, label }) => (
                <div key={label} className="px-6 py-8 text-center">
                  <p className="text-2xl font-bold tracking-tight text-foreground">
                    {value}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Features ── */}
        <section id="features" className="scroll-mt-16 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-12 text-center">
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">
                Features
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-foreground">
                Everything your school needs
              </h2>
              <p className="mt-3 text-muted-foreground">
                Designed around Bangladeshi school terms, sections, and BDT accounting.
              </p>
            </div>
            <div className="grid gap-px rounded-2xl border border-border bg-border sm:grid-cols-2">
              {FEATURES.map(({ icon: Icon, title, description }, i) => (
                <div
                  key={title}
                  className={`bg-card p-8 ${i === 0 ? "rounded-tl-2xl" : ""} ${i === 1 ? "rounded-tr-2xl sm:rounded-tr-2xl" : ""} ${i === 2 ? "rounded-bl-2xl sm:rounded-bl-2xl" : ""} ${i === 3 ? "rounded-br-2xl" : ""}`}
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

            {/* Schoora AI Highlight Bar */}
            <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-violet-500/25 bg-gradient-to-r from-blue-500/[0.06] via-violet-500/[0.05] to-card p-6 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Schoora AI · Powered by School Diary
                </div>
                <h3 className="text-base font-semibold text-foreground">
                  Universal school &amp; study assistant in EN, বাংলা, and Banglish
                </h3>
                <p className="text-sm text-muted-foreground">
                  Get daily briefings, step-by-step troubleshooting, study explanations, and human-approved notice drafts.
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
              >
                Try Schoora AI <ArrowRight className="h-4 w-4" />
              </Link>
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
                Live Workspace Preview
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
                        <span className="text-xs text-muted-foreground transition-colors group-hover:text-primary">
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
              Ready to digitize your school?
            </h2>
            <p className="mt-4 text-muted-foreground">
              Pick any demo role and explore the full platform — no sign-up
              required.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 active:scale-[0.98]"
              >
                Try a Demo Portal <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#portals"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
              >
                View Role Portals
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
