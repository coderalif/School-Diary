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
  onNav,
}: {
  navItems: NavItem[];
  pathname: string;
  dashboardPath: string;
  onNav?: () => void;
}) {
  return (
    <nav className="flex-1 px-2 py-3" aria-label="Sidebar">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          (item.href !== dashboardPath && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNav}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-100",
              isActive
                ? "nav-active"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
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
  const pathname     = usePathname();
  const [open, setOpen] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);
  const navItems  = ROLE_NAV_ITEMS[role];
  const roleMeta  = ROLE_METADATA[role];

  const handleLogout = async () => {
    setLoggingOut(true);
    try { await fetch("/api/v1/auth/logout", { method: "POST" }); }
    finally { window.location.replace("/login"); }
  };

  return (
    <div className="flex min-h-screen bg-background">

      {/* ── Desktop Sidebar ── */}
      <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-card lg:flex">
        {/* Brand */}
        <div className="flex h-14 items-center gap-2.5 border-b border-border px-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white">
            <BookOpen className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-foreground">School Diary</p>
            <p className="truncate text-[10px] text-muted-foreground leading-tight">{schoolName}</p>
          </div>
        </div>

        <SidebarNavLinks
          navItems={navItems}
          pathname={pathname}
          dashboardPath={roleMeta.dashboardPath}
        />

        {/* Footer */}
        <div className="border-t border-border p-3 space-y-2">
          <div className="flex items-center justify-between rounded-lg bg-secondary px-3 py-2">
            <span className="text-[11px] text-muted-foreground">Role</span>
            <Badge variant="default" className="text-[10px] px-1.5 py-0">{roleMeta.shortLabel}</Badge>
          </div>
          <p className="text-center text-[10px] text-muted-foreground">
            by{" "}
            <a href="https://github.com/coderalif" target="_blank" rel="noopener noreferrer" className="font-medium text-foreground hover:text-primary transition-colors">
              @coderalif
            </a>
          </p>
        </div>
      </aside>

      {/* ── Mobile Drawer ── */}
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="animate-slide-in relative z-10 flex w-64 flex-col border-r border-border bg-card shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white">
                  <BookOpen className="h-3.5 w-3.5" />
                </div>
                <span className="text-sm font-bold tracking-tight">School Diary</span>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary transition-colors" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <SidebarNavLinks
              navItems={navItems}
              pathname={pathname}
              dashboardPath={roleMeta.dashboardPath}
              onNav={() => setOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* ── Main ── */}
      <div className="flex min-w-0 flex-1 flex-col">

        {/* ── Header ── */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-sm sm:px-5">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setOpen(true)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary transition-colors lg:hidden" aria-label="Menu">
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden text-xs font-semibold uppercase tracking-widest text-muted-foreground sm:block">
              {roleMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link href={`${roleMeta.dashboardPath}/notices`} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors" aria-label="Notices">
              <Bell className="h-4 w-4" />
            </Link>

            <div className="mx-1.5 h-5 w-px bg-border" />

            {/* User */}
            <Link href="/profile" className="flex items-center gap-2 rounded-lg px-2 py-1 transition-colors hover:bg-secondary">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt={userName} className="h-6 w-6 rounded-full border border-border object-cover" />
              ) : (
                <div className="relative flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                  <User className="h-3.5 w-3.5" />
                  <span className="status-active absolute" />
                </div>
              )}
              <div className="hidden text-left md:block">
                <p className="text-xs font-semibold leading-none text-foreground">{userName}</p>
                <p className="mt-0.5 text-[10px] leading-none text-muted-foreground">{userEmail}</p>
              </div>
            </Link>

            <button type="button" onClick={handleLogout} disabled={loggingOut} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors disabled:opacity-40" title="Sign out" aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* ── Content ── */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
