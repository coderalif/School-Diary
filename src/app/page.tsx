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
import { ProductShowcase } from "@/components/home/product-showcase";

/* ─────────────────────────────────────────────────────────
   Product Content
───────────────────────────────────────────────────────── */
const FEATURES = [
  {
    icon: NotebookPen,
    title: "Daily Class Diary & Homework",
    description:
      "Teachers publish classwork and homework once per section. Parents and students see every subject clearly organized by date.",
  },
  {
    icon: CalendarCheck,
    title: "Morning & Day Shift Attendance",
    description:
      "Fast daily roll call designed for Bangladeshi school shifts, with automatic Asia/Dhaka date tracking and leave records.",
  },
  {
    icon: FileText,
    title: "Exams, Marks & GPA 5.00",
    description:
      "Enter subject marks, apply pass-mark rules automatically, and publish clean term report cards when results are ready.",
  },
  {
    icon: Receipt,
    title: "BDT (৳) Fee Ledger & Receipts",
    description:
      "Generate monthly tuition invoices, verify payments, and maintain an accurate financial ledger for every student.",
  },
];

const HIGHLIGHTS = [
  { value: "Class 1–12", label: "Bangla & English Medium" },
  { value: "Morning & Day", label: "Shift-Aware Routines" },
  { value: "GPA 5.00", label: "BD Grading & Transcripts" },
  { value: "BDT ৳", label: "Tuition & Fee Receipts" },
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
      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-85"
    >
      {label}
      <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  );
}

async function HeroCTA() {
  const session = await getOptionalSession();
  const href = session ? ROLE_HOME_PATH[session.role] : "/login";
  const label = session ? "Open Dashboard" : "Sign in to Portal";
  return (
    <Link
      href={href}
      className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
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
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BookOpen className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-foreground">
              School Diary
            </span>
            <span className="hidden rounded-md border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground sm:inline">
              Bangladesh
            </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            <a
              href="#features"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Features
            </a>
            <a
              href="#portals"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Portals
            </a>
            <a
              href="https://github.com/coderalif/School-Diary"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              GitHub
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Suspense
              fallback={
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-4 text-sm font-semibold text-background"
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
        <section className="hero-surface">
          <div className="mx-auto max-w-6xl px-4 pb-20 pt-16 text-center sm:px-6 lg:pt-24">
            <p className="mb-4 text-sm font-semibold text-primary">
              School Management &amp; Digital Diary
            </p>

            <h1 className="mx-auto max-w-4xl text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem] lg:leading-[1.1]">
              The everyday workspace for Bangladeshi schools
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Manage daily class diaries, shift attendance, term exam results,
              and BDT tuition fees in one clear system — connecting teachers,
              parents, students, and school administration.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Suspense
                fallback={
                  <Link
                    href="/login"
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground"
                  >
                    Sign in to Portal <ArrowRight className="h-4 w-4" />
                  </Link>
                }
              >
                <HeroCTA />
              </Suspense>
              <a
                href="#portals"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
              >
                Explore Role Portals
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground">
              {[
                "Bangla & English Medium",
                "Private Parent & Student Access",
                "Printable Transcripts & Receipts",
              ].map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  {item}
                </span>
              ))}
            </div>

            <ProductShowcase />
          </div>
        </section>

        {/* ── School Highlights Strip ── */}
        <section className="border-y border-border bg-secondary/35">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-2 divide-x divide-y divide-border md:grid-cols-4 md:divide-y-0">
              {HIGHLIGHTS.map(({ value, label }) => (
                <div key={label} className="px-6 py-8 text-center">
                  <p className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    {value}
                  </p>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Core Features ── */}
        <section id="features" className="scroll-mt-16 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-12 text-center">
              <p className="text-sm font-semibold text-primary">Core Modules</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Built for how schools work every day
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-base text-muted-foreground">
                No spreadsheets, no lost paper diaries — every record stays
                organized by academic session, class, and section.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-border bg-card p-7 transition-colors hover:border-border-strong"
                >
                  <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-secondary text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Role Portals ── */}
        <section
          id="portals"
          className="scroll-mt-16 border-t border-border bg-secondary/25 py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-12 text-center">
              <p className="text-sm font-semibold text-primary">
                Dedicated Portals
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Clear access for every role in your school
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-base text-muted-foreground">
                Select a portal below to sign in to the workspace designed for
                your responsibilities.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ROLES.map(({ key, icon: Icon }) => {
                const meta = ROLE_METADATA[key];
                return (
                  <Link
                    key={key}
                    href={`/login?portal=${key}`}
                    className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-6 transition-all duration-150 card-interactive hover:border-primary/40"
                  >
                    <div>
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-secondary text-foreground transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="text-sm font-medium text-muted-foreground transition-colors group-hover:text-primary">
                          Open →
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-foreground">
                        {meta.label}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {meta.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Closing CTA ── */}
        <section className="border-t border-border py-20">
          <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              Ready to explore School Diary?
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Sign in with any role portal to test daily diaries, attendance,
              report cards, and BDT fee management.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/login"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
              >
                Go to Sign in <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="https://github.com/coderalif/School-Diary"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
              >
                View Source Code <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border bg-background">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-7 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-primary text-primary-foreground">
              <BookOpen className="h-3.5 w-3.5" />
            </div>
            <span className="font-semibold text-foreground">School Diary</span>
            <span>· © 2026</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <span className="flex items-center gap-1.5">
              <Code2 className="h-4 w-4" />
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
              className="flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              <Mail className="h-4 w-4" /> mdalifhosen876@gmail.com
            </a>
            <a
              href="https://github.com/coderalif/School-Diary"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 transition-colors hover:text-foreground"
            >
              GitHub <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
