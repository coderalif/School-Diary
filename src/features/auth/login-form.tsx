"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_METADATA, type UserRole } from "@/types/roles";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useToast } from "@/components/ui/toast";

const PORTALS = [
  { key: "school_admin", label: "School Admin",  email: "admin@dhakaideal.edu.bd" },
  { key: "teacher",      label: "Teacher",        email: "teacher@dhakaideal.edu.bd" },
  { key: "accountant",   label: "Accountant",     email: "accountant@dhakaideal.edu.bd" },
  { key: "parent",       label: "Parent",         email: "parent@dhakaideal.edu.bd" },
  { key: "student",      label: "Student",        email: "student@dhakaideal.edu.bd" },
  { key: "super_admin",  label: "Super Admin",    email: "superadmin@schooldiary.edu.bd" },
] as const;

export interface ActiveSessionBanner {
  name: string; roleLabel: string; dashboardHref: string;
}

export function LoginForm({ activeSession }: { activeSession?: ActiveSessionBanner | null }) {
  const searchParams  = useSearchParams();
  const portal        = PORTALS.find((p) => p.key === searchParams.get("portal"));
  const portalKey     = searchParams.get("portal") as UserRole | null;
  const portalMeta    = portalKey && portalKey in ROLE_METADATA ? ROLE_METADATA[portalKey] : null;
  const { toast }     = useToast();

  const [identifier,   setIdentifier]   = React.useState(portal?.email ?? "");
  const [password,     setPassword]     = React.useState("");
  const [showPw,       setShowPw]       = React.useState(false);
  const [submitting,   setSubmitting]   = React.useState(false);
  const [errorMsg,     setErrorMsg]     = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErrorMsg(null); setSubmitting(true);
    try {
      const res     = await fetch("/api/v1/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ identifier, password }) });
      const payload = await res.json() as { success: boolean; data?: { user: { redirectTo: string; name: string } }; error?: { message: string } };
      if (!res.ok || !payload.success || !payload.data) {
        const msg = payload.error?.message ?? "Unable to sign in. Check your credentials.";
        setErrorMsg(msg); toast({ type: "error", title: "Sign in failed", description: msg }); return;
      }
      toast({ type: "success", title: `Welcome back, ${payload.data.user.name}` });
      window.location.replace(payload.data.user.redirectTo);
    } catch {
      const msg = "Network error. Please try again.";
      setErrorMsg(msg); toast({ type: "error", title: "Sign in failed", description: msg });
    } finally { setSubmitting(false); }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <Link href={activeSession ? "/?home=1" : "/"} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </Link>
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-white">
            <BookOpen className="h-3.5 w-3.5" />
          </div>
          <span className="text-sm font-bold tracking-tight">School Diary</span>
        </div>
        <ThemeToggle />
      </div>

      {/* Form */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[url('/images/hero-campus.jpg')] bg-cover bg-center opacity-[0.14] grayscale-[20%] dark:opacity-[0.09]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background"
        />
        <div className="relative z-10 w-full max-w-sm animate-fade-up">

          {/* Header */}
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Sign in</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Use your school-issued email or +880 phone
            </p>
          </div>

          {/* Active session */}
          {activeSession && (
            <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/60 px-4 py-3 text-sm">
              <div>
                <p className="font-semibold text-foreground">Signed in as {activeSession.name}</p>
                <p className="text-xs text-muted-foreground">{activeSession.roleLabel}</p>
              </div>
              <Link href={activeSession.dashboardHref} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary/90 transition-colors">
                Open <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          )}

          {/* Card */}
          <div className="rounded-2xl border border-border bg-card shadow-sm">
            <div className="border-b border-border px-5 py-4">
              <p className="text-sm font-semibold text-foreground">
                {portalMeta ? `${portalMeta.label} Portal` : "Account Login"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Enter your school-issued credentials to continue
              </p>
            </div>

            <div className="p-5">
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMsg && (
                  <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/8 px-3.5 py-2.5 text-sm text-destructive">
                    {errorMsg}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="identifier" required>Email or Phone</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="identifier" type="text" autoComplete="username" placeholder="name@school.edu.bd" value={identifier} onChange={(e) => setIdentifier(e.target.value)} className="pl-9" required />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password" required>Password</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="password" type={showPw ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9 pr-10" required />
                    <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors" aria-label={showPw ? "Hide password" : "Show password"}>
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" className="w-full" isLoading={submitting}>
                  {!submitting && "Sign In"}
                </Button>
              </form>

              {/* Demo section */}
              <div className="mt-5 space-y-3 border-t border-border pt-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-medium">Try a demo role</span>
                  <button type="button" onClick={() => { setPassword("DemoPass#2026"); setErrorMsg(null); }} className="rounded-md border border-border bg-secondary px-2 py-1 font-mono text-[11px] text-foreground hover:border-primary/40 hover:text-primary transition-colors">
                    Fill: DemoPass#2026
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PORTALS.map((p) => {
                    const selected = identifier.trim().toLowerCase() === p.email;
                    return (
                      <button key={p.key} type="button" onClick={() => { setIdentifier(p.email); setErrorMsg(null); }}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-all duration-100 ${selected ? "border-primary bg-primary/8 text-primary" : "border-border bg-secondary/50 text-muted-foreground hover:border-border-strong hover:text-foreground"}`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                <p className="rounded-lg border border-border bg-secondary/40 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                  <strong className="text-foreground">No public sign-up.</strong>{" "}
                  Accounts are provisioned by your School Admin. Pick any role above and fill the demo password.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
