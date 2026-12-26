import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarCheck,
  Check,
  Code2,
  ExternalLink,
  FileText,
  GraduationCap,
  Mail,
  NotebookPen,
  Receipt,
  Shield,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { getOptionalSession } from "@/modules/identity/policy";
import { ROLE_HOME_PATH } from "@/modules/identity/service";
import { ROLE_METADATA, type UserRole } from "@/types/roles";
import { ThemeToggle } from "@/components/layout/theme-toggle";

/* ─────────────────────────────────────────────────────────
   Product & Domain Copy
───────────────────────────────────────────────────────── */
const CAPABILITY_STRIP = [
  {
    icon: NotebookPen,
    title: "Daily Class Diary",
    detail: "Subject-wise classwork & homework synced to parents",
  },
  {
    icon: CalendarCheck,
    title: "Shift Attendance",
    detail: "Morning & Day shift registers with Asia/Dhaka date lock",
  },
  {
    icon: FileText,
    title: "Exams & GPA 5.00",
    detail: "Configurable grading scales, mark entry & report cards",
  },
  {
    icon: Receipt,
    title: "BDT Fee Ledger",
    detail: "Monthly tuition invoices, approvals & payment receipts",
  },
];

const WORKFLOW_GROUPS = [
  {
    eyebrow: "Teachers & Coordinators",
    title: "Less paperwork before the bell rings",
    description:
      "Take class-wise attendance in under a minute, post today’s homework once for the whole section, and submit term marks without spreadsheet formulas.",
    points: [
      "Morning & Day shift class routines",
      "Daily classroom brief & attendance summary",
      "Direct subject mark entry with pass-mark rules",
    ],
  },
  {
    eyebrow: "Parents & Students",
    title: "Everything from school, clearly organized",
    description:
      "Parents see only their own children’s homework, attendance records, published report cards, and monthly fee status — in English or Bangla.",
    points: [
      "Today’s homework & submission checklist",
      "Term transcripts & subject-wise grades",
      "Weekly study planner & school notices",
    ],
  },
  {
    eyebrow: "Principals & Accountants",
    title: "Full visibility across academics and BDT billing",
    description:
      "Configure sessions, classes, and teacher assignments while tracking tuition collections, pending payment approvals, and overdue invoices.",
    points: [
      "Multi-school & branch data separation",
      "Integer-accurate BDT (৳) fee accounting",
      "Targeted notices by class, section, or role",
    ],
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

/* ─────────────────────────────────────────────────────────
   Server Components
───────────────────────────────────────────────────────── */
async function NavCTA() {
  const session = await getOptionalSession();
  const href = session ? ROLE_HOME_PATH[session.role] : "/login";
  const label = session ? "Dashboard" : "Sign in";
  return (
    <Link
      href={href}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-3.5 text-sm font-medium text-background transition-opacity hover:opacity-85"
    >
      {label}
      <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  );
}

async function HeroCTA() {
  const session = await getOptionalSession();
  const href = session ? ROLE_HOME_PATH[session.role] : "/login";
  const label = session ? "Open Workspace" : "Sign in to Workspace";
  return (
    <Link
      href={href}
      className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
    >
      {label}
      <ArrowRight className="h-4 w-4" />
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

      {/* ── Header ── */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BookOpen className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-foreground">
              School Diary
            </span>
            <span className="hidden rounded border border-border bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline">
              Bangladesh
            </span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            <a
              href="#workflows"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Workflows
            </a>
            <a
              href="#portals"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Portals
            </a>
            <a
              href="https://github.com/coderalif/School-Diary"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Source
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Suspense
              fallback={
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-3.5 text-sm font-medium text-background"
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
        {/* ── Hero + Authentic Product Preview ── */}
        <section className="hero-surface border-b border-border">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-primary">
                Academic &amp; Operations Suite · Session 2026
              </p>

              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
                Run your school’s daily diary, attendance, and fees in one place.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
                Built around how Bangladeshi schools actually operate — morning
                and day shifts, subject-wise homework diaries, GPA 5.00 report
                cards, and transparent BDT tuition ledgers.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Suspense
                  fallback={
                    <Link
                      href="/login"
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
                    >
                      Sign in to Workspace <ArrowRight className="h-4 w-4" />
                    </Link>
                  }
                >
                  <HeroCTA />
                </Suspense>
                <a
                  href="#portals"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  View Role Portals
                </a>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-5 text-xs text-muted-foreground">
                <span>Bangla &amp; English Medium</span>
                <span aria-hidden="true">·</span>
                <span>Morning &amp; Day Shifts</span>
                <span aria-hidden="true">·</span>
                <span>BDT (৳) Fee Ledger</span>
              </div>
            </div>

            {/* Right: Realistic Workspace Preview */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                {/* Window Header */}
                <div className="flex items-center justify-between border-b border-border bg-secondary/50 px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">
                      Dhaka Ideal Model School
                    </span>
                    <span className="text-muted-foreground">·</span>
                    <span className="text-muted-foreground">
                      Class 8 · Section A (Morning)
                    </span>
                  </div>
                  <span className="rounded bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground border border-border tabular-nums">
                    Sun, 26 Dec
                  </span>
                </div>

                {/* Preview Body */}
                <div className="divide-y divide-border">
                  {/* Daily Diary Block */}
                  <div className="p-4">
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Today’s Class Diary
                      </span>
                      <span className="text-[11px] font-medium text-primary">
                        2 Entries Published
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3 rounded-lg border border-border bg-background p-3">
                        <div>
                          <p className="text-xs font-semibold text-foreground">
                            Mathematics — Algebraic Formulae
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Complete Exercise 4.2 (Questions 1–6) in classwork
                            notebook.
                          </p>
                        </div>
                        <span className="shrink-0 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                          09:15 AM
                        </span>
                      </div>
                      <div className="flex items-start justify-between gap-3 rounded-lg border border-border bg-background p-3">
                        <div>
                          <p className="text-xs font-semibold text-foreground">
                            বাংলা প্রথম পত্র — ভাবসম্প্রসারণ
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            অধ্যায় ৩ থেকে মূলভাব ও অনুশীলনী লিখে আনা।
                          </p>
                        </div>
                        <span className="shrink-0 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                          10:05 AM
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Attendance & Fee Snapshot */}
                  <div className="grid grid-cols-2 divide-x divide-border bg-secondary/20">
                    <div className="p-4">
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Morning Roll Call
                      </p>
                      <p className="mt-1 text-lg font-bold text-foreground tabular-nums">
                        38 / 40{" "}
                        <span className="text-xs font-normal text-muted-foreground">
                          Present
                        </span>
                      </p>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                        <div className="h-full w-[95%] rounded-full bg-primary" />
                      </div>
                    </div>
                    <div className="p-4">
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Tuition &amp; Term Status
                      </p>
                      <p className="mt-1 text-lg font-bold text-foreground tabular-nums">
                        ৳ 2,400{" "}
                        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          Paid
                        </span>
                      </p>
                      <p className="mt-1.5 text-[11px] text-muted-foreground tabular-nums">
                        Half-Yearly GPA 4.88 · Verified
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 4-Column Capability Strip ── */}
        <section className="border-b border-border bg-secondary/30">
          <div className="mx-auto grid max-w-6xl divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            {CAPABILITY_STRIP.map(({ icon: Icon, title, detail }) => (
              <div key={title} className="px-5 py-6">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Icon className="h-4 w-4 text-primary" />
                  <span>{title}</span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Workflows by Audience ── */}
        <section id="workflows" className="scroll-mt-16 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Designed for daily school operations
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                One shared record across classrooms, parents, and accounts
              </h2>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {WORKFLOW_GROUPS.map((group) => (
                <div
                  key={group.eyebrow}
                  className="flex flex-col rounded-xl border border-border bg-card p-6"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                    {group.eyebrow}
                  </p>
                  <h3 className="mt-2 text-base font-semibold text-foreground">
                    {group.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {group.description}
                  </p>
                  <ul className="mt-5 space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
                    {group.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Role Portals Directory ── */}
        <section
          id="portals"
          className="scroll-mt-16 border-t border-border bg-secondary/25 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Role Workspaces
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">
                  Dedicated portals for every staff and family role
                </h2>
              </div>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                Go to sign in <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ROLES.map(({ key, icon: Icon }) => {
                const meta = ROLE_METADATA[key];
                return (
                  <Link
                    key={key}
                    href={`/login?portal=${key}`}
                    className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40"
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-secondary text-foreground transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="text-xs font-medium text-muted-foreground transition-colors group-hover:text-primary">
                          Sign in →
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-foreground">
                        {meta.label}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {meta.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border bg-background">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-5 w-5 items-center justify-center rounded bg-primary text-primary-foreground">
              <BookOpen className="h-3 w-3" />
            </div>
            <span className="font-semibold text-foreground">School Diary</span>
            <span>· © 2026</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="flex items-center gap-1.5">
              <Code2 className="h-3.5 w-3.5" />
              Engineered by{" "}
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
              <Mail className="h-3.5 w-3.5" /> mdalifhosen876@gmail.com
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
