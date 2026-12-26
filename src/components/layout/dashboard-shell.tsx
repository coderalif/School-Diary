"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BookOpen, LogOut, Menu, User, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ROLE_NAV_ITEMS, type NavItem } from "@/lib/navigation";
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

function SidebarNavLinks({
  navItems,
  pathname,
  dashboardPath,
  onNavigate,
}: {
  navItems: NavItem[];
  pathname: string;
  dashboardPath: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex-1 space-y-0.5 px-3 py-4" aria-label="Sidebar Navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          (item.href !== dashboardPath && pathname.startsWith(`${item.href}/`));

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150",
              isActive
                ? "nav-active"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}
          >
            <div
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all duration-150",
                isActive
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground group-hover:bg-secondary group-hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardShell({
  role,
  userName = "Demo User",
  userEmail = "demo@schooldiary.edu.bd",
  avatarUrl,
  schoolName = "Dhaka Ideal Model School",
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  const navItems = ROLE_NAV_ITEMS[role];
  const roleMeta = ROLE_METADATA[role];

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } finally {
      window.location.replace("/login");
    }
  };

  return (
    <div className="flex min-h-screen bg-background">

      {/* ── Desktop Sidebar ── */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
        {/* Logo */}
        <div className="flex h-16 items-center gap-3 border-b border-border px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/30">
            <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground tracking-tight">School Diary</p>
            <p className="truncate text-[11px] text-muted-foreground leading-tight">{schoolName}</p>
          </div>
        </div>

        <SidebarNavLinks
          navItems={navItems}
          pathname={pathname}
          dashboardPath={roleMeta.dashboardPath}
        />

        {/* Footer */}
        <div className="space-y-2 border-t border-border p-4">
          <div className="flex items-center justify-between rounded-xl bg-secondary/70 px-3 py-2.5">
            <span className="text-xs text-muted-foreground">Role</span>
            <Badge variant="default">{roleMeta.shortLabel}</Badge>
          </div>
          <p className="text-center text-[11px] text-muted-foreground px-1">
            Dev:{" "}
            <a
              href="https://github.com/coderalif"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground hover:text-primary transition-colors"
            >
              @coderalif
            </a>
          </p>
        </div>
      </aside>

      {/* ── Mobile Drawer ── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="animate-slide-in relative z-10 flex w-72 max-w-[85vw] flex-col bg-card shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="text-sm font-bold tracking-tight">School Diary</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SidebarNavLinks
              navItems={navItems}
              pathname={pathname}
              dashboardPath={roleMeta.dashboardPath}
              onNavigate={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* ── Main Column ── */}
      <div className="flex min-w-0 flex-1 flex-col">

        {/* ── Header ── */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {roleMeta.label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <ThemeToggle />

            {/* Notifications */}
            <Link
              href={`${roleMeta.dashboardPath}/notices`}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              aria-label="Notices"
            >
              <Bell className="h-4 w-4" />
            </Link>

            {/* Divider */}
            <div className="mx-1 h-6 w-px bg-border" />

            {/* User */}
            <Link
              href="/profile"
              className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-secondary"
              title="Profile"
            >
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={userName}
                  className="h-7 w-7 rounded-full border border-border object-cover"
                />
              ) : (
                <div className="relative flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-emerald-500" />
                </div>
              )}
              <div className="hidden text-left md:block">
                <p className="text-xs font-semibold leading-none text-foreground">{userName}</p>
                <p className="mt-0.5 text-[11px] leading-none text-muted-foreground">{userEmail}</p>
              </div>
            </Link>

            {/* Logout */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors disabled:opacity-50"
              title="Sign Out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* ── Page Content ── */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
