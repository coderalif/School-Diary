"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Eye, EyeOff, Lock, Mail, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useToast } from "@/components/ui/toast";

const DEMO_PORTALS = [
  { key: "school_admin", label: "School Admin",  email: "admin@dhakaideal.edu.bd" },
  { key: "teacher",      label: "Teacher",        email: "teacher@dhakaideal.edu.bd" },
  { key: "accountant",   label: "Accountant",     email: "accountant@dhakaideal.edu.bd" },
  { key: "parent",       label: "Parent",         email: "parent@dhakaideal.edu.bd" },
  { key: "student",      label: "Student",        email: "student@dhakaideal.edu.bd" },
  { key: "super_admin",  label: "Super Admin",    email: "superadmin@schooldiary.edu.bd" },
] as const;

export interface ActiveSessionBanner {
  name: string;
  roleLabel: string;
  dashboardHref: string;
}

export function LoginForm({ activeSession }: { activeSession?: ActiveSessionBanner | null }) {
  const searchParams = useSearchParams();
  const portalParam   = searchParams.get("portal");
  const matchedPortal = DEMO_PORTALS.find((p) => p.key === portalParam);

  const { toast } = useToast();
  const [identifier,   setIdentifier]   = React.useState(matchedPortal?.email ?? "");
  const [password,     setPassword]     = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMsg,     setErrorMsg]     = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const payload = await res.json() as {
        success: boolean;
        data?: { user: { redirectTo: string; name: string } };
        error?: { message: string };
      };
      if (!res.ok || !payload.success || !payload.data) {
        const msg = payload.error?.message ?? "Unable to sign in. Please check your credentials.";
        setErrorMsg(msg);
        toast({ type: "error", title: "Sign in failed", description: msg });
        return;
      }
      toast({ type: "success", title: `Welcome back, ${payload.data.user.name}` });
      window.location.replace(payload.data.user.redirectTo);
    } catch {
      const msg = "Network error. Please try again.";
      setErrorMsg(msg);
      toast({ type: "error", title: "Sign in failed", description: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-mesh">

      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>
        <ThemeToggle />
      </div>

      {/* Center form */}
      <div className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-[420px] space-y-6 animate-fade-up">

          {/* Brand */}
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/30">
              <BookOpen className="h-7 w-7" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Sign in to School Diary
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Use your school-issued email or +880 phone number
              </p>
            </div>
          </div>

          {/* Active session banner */}
          {activeSession && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/8 px-4 py-3.5 text-sm">
              <div>
                <p className="font-semibold text-foreground">Already signed in as {activeSession.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Active: {activeSession.roleLabel}</p>
              </div>
              <Link
                href={activeSession.dashboardHref}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Open
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {/* Card */}
          <div className="rounded-2xl border border-border bg-card shadow-lg">
            <div className="border-b border-border px-6 py-5">
              <h2 className="text-base font-semibold text-foreground">
                {matchedPortal ? `${matchedPortal.label} Portal` : "Account Login"}
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Each role has an isolated workspace
              </p>
            </div>

            <div className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm text-destructive"
                  >
                    {errorMsg}
                  </div>
                )}

                {/* Email */}
                <div className="space-y-1.5">
                  <Label htmlFor="identifier" required>Email or Phone</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="identifier"
                      type="text"
                      autoComplete="username"
                      placeholder="name@school.edu.bd or 01712345678"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="pl-9"
                      required
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <Label htmlFor="password" required>Password</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-9 pr-11"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword
                        ? <EyeOff className="h-4 w-4" />
                        : <Eye    className="h-4 w-4" />
                      }
                    </button>
                  </div>
                </div>

                <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
                  Sign In
                  {!isSubmitting && <ArrowRight className="h-4 w-4" />}
                </Button>
              </form>

              {/* Demo section */}
              <div className="mt-6 space-y-3">
                <div className="divider-label">Demo Portals</div>

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>1. Pick a role</span>
                  <button
                    type="button"
                    onClick={() => { setPassword("DemoPass#2026"); setErrorMsg(null); }}
                    className="rounded-lg border border-border bg-secondary/60 px-2.5 py-1 font-mono text-[11px] text-foreground hover:border-primary/40 hover:text-primary transition-colors"
                  >
                    Fill: DemoPass#2026
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {DEMO_PORTALS.map((account) => {
                    const isSelected = identifier.trim().toLowerCase() === account.email;
                    return (
                      <button
                        key={account.key}
                        type="button"
                        onClick={() => { setIdentifier(account.email); setErrorMsg(null); }}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all duration-150 ${
                          isSelected
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-secondary/50 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                        }`}
                      >
                        {account.label}
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-border bg-secondary/40 p-3.5 text-xs text-muted-foreground leading-relaxed">
                  <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                    <Sparkles className="h-3 w-3 text-primary" />
                    No public sign-up.
                  </span>{" "}
                  Accounts are provisioned by your School Admin. Pick any role above and fill the demo password to explore all portals.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
