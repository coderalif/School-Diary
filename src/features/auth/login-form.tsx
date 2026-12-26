"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useToast } from "@/components/ui/toast";

const DEMO_PORTAL_ACCOUNTS = [
  { key: "school_admin", label: "School Admin", email: "admin@dhakaideal.edu.bd" },
  { key: "teacher", label: "Teacher", email: "teacher@dhakaideal.edu.bd" },
  { key: "accountant", label: "Accountant", email: "accountant@dhakaideal.edu.bd" },
  { key: "parent", label: "Parent", email: "parent@dhakaideal.edu.bd" },
  { key: "student", label: "Student", email: "student@dhakaideal.edu.bd" },
  { key: "super_admin", label: "Super Admin", email: "superadmin@schooldiary.edu.bd" },
] as const;

export interface ActiveSessionBanner {
  name: string;
  roleLabel: string;
  dashboardHref: string;
}

export function LoginForm({ activeSession }: { activeSession?: ActiveSessionBanner | null }) {
  const searchParams = useSearchParams();
  const portalParam = searchParams.get("portal");
  const matchedPortal = DEMO_PORTAL_ACCOUNTS.find((p) => p.key === portalParam);

  const { toast } = useToast();
  const [identifier, setIdentifier] = React.useState(matchedPortal?.email ?? "");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });

      const payload = (await response.json()) as {
        success: boolean;
        data?: { user: { redirectTo: string; name: string } };
        error?: { message: string };
      };

      if (!response.ok || !payload.success || !payload.data) {
        const msg = payload.error?.message ?? "Unable to sign in. Please check your credentials.";
        setErrorMessage(msg);
        toast({ type: "error", title: "Sign in failed", description: msg });
        return;
      }

      toast({
        type: "success",
        title: `Welcome back, ${payload.data.user.name}`,
      });
      // why: Use full document navigation so Next.js client router cache never serves a previous role's layout.
      window.location.replace(payload.data.user.redirectTo);
    } catch {
      const msg = "Network error while signing in. Please try again.";
      setErrorMessage(msg);
      toast({ type: "error", title: "Sign in failed", description: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="flex items-center justify-between px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>
        <ThemeToggle />
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-md space-y-6">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight">
              Sign in to School Diary
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Sign in with your school-issued email or +880 phone. Sessions stay active for 7 days.
            </p>
          </div>

          {activeSession && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-xs">
              <div>
                <p className="font-medium text-foreground">
                  Already signed in as {activeSession.name}
                </p>
                <p className="text-muted-foreground">
                  Active workspace: {activeSession.roleLabel}
                </p>
              </div>
              <Link
                href={activeSession.dashboardHref}
                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-primary px-3 py-1.5 font-medium text-primary-foreground hover:bg-primary/90"
              >
                Open
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle>
                {matchedPortal ? `${matchedPortal.label} Login` : "Account Login"}
              </CardTitle>
              <CardDescription>
                Each role has its own email and isolated workspace.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  >
                    {errorMessage}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="identifier" required>
                    Email or Phone Number
                  </Label>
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

                <div className="space-y-2">
                  <Label htmlFor="password" required>
                    Password
                  </Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-9 pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button type="submit" className="w-full" isLoading={isSubmitting}>
                  Sign In
                </Button>
              </form>

              <div className="mt-5 border-t border-border pt-4">
                <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>1. Choose a demo role</span>
                  <button
                    type="button"
                    onClick={() => {
                      setPassword("DemoPass#2026");
                      setErrorMessage(null);
                    }}
                    className="rounded border border-border bg-secondary/60 px-2 py-0.5 font-mono text-[11px] text-foreground transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    Fill Password: DemoPass#2026
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DEMO_PORTAL_ACCOUNTS.map((account) => {
                    const isSelected = identifier.trim().toLowerCase() === account.email;
                    return (
                      <button
                        key={account.key}
                        type="button"
                        onClick={() => {
                          setIdentifier(account.email);
                          setErrorMessage(null);
                        }}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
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

                <div className="mt-4 rounded-md border border-border/80 bg-secondary/40 p-3 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">No public Sign Up:</span>{" "}
                  For student and parent privacy, accounts are provisioned by your{" "}
                  <span className="font-medium text-foreground">School Admin</span>. To test all portals, pick any demo role above and click{" "}
                  <span className="font-mono text-foreground">Fill Password</span>.
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
