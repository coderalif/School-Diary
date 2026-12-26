"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpen,
  LogOut,
  Menu,
  User,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ROLE_NAV_ITEMS } from "@/lib/navigation";
import { ROLE_METADATA, type UserRole } from "@/types/roles";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";

interface DashboardShellProps {
  role: UserRole;
  userName?: string;
  userEmail?: string;
  avatarUrl?: string;
  schoolName?: string;
  children: React.ReactNode;
}

/**
 * Shared responsive SaaS dashboard shell used across all 10 role portals.
 * Includes desktop sidebar, mobile slide-over drawer, sticky header, theme toggle, and user menu.
 */
export function DashboardShell({
  role,
  userName = "Demo User",
  userEmail = "demo@schooldiary.edu.bd",
  avatarUrl,
  schoolName = "Dhaka Ideal Model School",
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  const navItems = ROLE_NAV_ITEMS[role];
  const roleMeta = ROLE_METADATA[role];

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } finally {
      // why: Full navigation clears cached RSC payloads from the previous role session.
      window.location.replace("/login");
    }
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Sidebar Navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          (item.href !== roleMeta.dashboardPath && pathname.startsWith(`${item.href}/`));

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
              isActive
                ? "bg-primary/10 text-primary ring-1 ring-primary/20 shadow-2xs"
                : "text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">School Diary</p>
            <p className="truncate text-xs text-muted-foreground">{schoolName}</p>
          </div>
        </div>

        {renderNavLinks()}

        <div className="space-y-2 border-t border-border p-4">
          <div className="flex items-center justify-between rounded-md bg-secondary/60 px-3 py-2">
            <span className="text-xs font-medium text-muted-foreground">Portal Role</span>
            <Badge variant="default">{roleMeta.shortLabel}</Badge>
          </div>
          <p className="px-1 text-center text-[11px] text-muted-foreground">
            Web Developer:{" "}
            <a
              href="https://github.com/coderalif"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground transition-colors hover:text-primary"
            >
              Alif (@coderalif)
            </a>
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-card shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="text-sm font-semibold">School Diary</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-2 text-muted-foreground hover:bg-secondary lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {roleMeta.label} Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href={`${roleMeta.dashboardPath}/notices`}
              className="relative rounded-md p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label="Notifications"
              title="Notifications & Notices"
            >
              <Bell className="h-4 w-4" />
            </Link>

            <div className="ml-1 flex items-center gap-2 border-l border-border pl-3">
              <Link
                href="/profile"
                title="Profile & Settings"
                className="flex items-center gap-2.5 rounded-md px-1.5 py-1 transition-colors hover:bg-secondary"
              >
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={userName}
                    className="h-8 w-8 rounded-full border border-border object-cover"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <User className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}
                <div className="hidden text-left md:block">
                  <p className="text-xs font-semibold leading-none text-foreground">{userName}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{userEmail}</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50"
                title="Sign Out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
