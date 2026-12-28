"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Bell, BookOpen, LogOut, Menu, Search, Sparkles, User, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ROLE_NAV_ITEMS, type NavItem } from "@/lib/navigation";
import { ROLE_METADATA, type UserRole } from "@/types/roles";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SchoolAssistantDrawer } from "@/features/ai/school-assistant-drawer";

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
  const router       = useRouter();
  const [open, setOpen] = React.useState(false);
  const [aiOpen, setAiOpen] = React.useState(false);
  const [cmdOpen, setCmdOpen] = React.useState(false);
  const [cmdQuery, setCmdQuery] = React.useState("");
  const [loggingOut, setLoggingOut] = React.useState(false);
  const navItems  = ROLE_NAV_ITEMS[role];
  const roleMeta  = ROLE_METADATA[role];

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const commandLinks = React.useMemo(() => {
    const adminExtras =
      role === "school_admin"
        ? [
            { label: "Class Routine", href: "/admin/routine", group: "Admin Extra" },
            { label: "School Notices", href: "/admin/notices", group: "Admin Extra" },
          ]
        : [];
    const base = [
      ...navItems.map((n) => ({ label: n.label, href: n.href, group: roleMeta.label })),
      ...adminExtras,
      { label: "Schoora AI Workspace", href: "/assistant", group: "AI Assistant" },
      { label: "Profile & Avatar Settings", href: "/profile", group: "Account" },
      { label: "Public Homepage", href: "/?home=1", group: "General" },
    ];
    const q = cmdQuery.trim().toLowerCase();
    return q ? base.filter((b) => b.label.toLowerCase().includes(q) || b.group.toLowerCase().includes(q)) : base;
  }, [cmdQuery, navItems, role, roleMeta.label]);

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
          <p className="text-center text-[10px] text-muted-foreground tabular-nums">
            Session 2026 · Asia/Dhaka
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

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => { setCmdQuery(""); setCmdOpen(true); }}
              className="hidden sm:inline-flex h-8 items-center gap-2 rounded-lg border border-border bg-background px-2.5 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground cursor-pointer"
              aria-label="Quick jump (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Quick jump</span>
              <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                Ctrl K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-violet-500/30 bg-gradient-to-r from-blue-500/10 to-violet-500/10 px-2.5 text-xs font-semibold text-foreground transition-all hover:border-violet-500/50 hover:from-blue-500/15 hover:to-violet-500/15 cursor-pointer"
              aria-label="Open School AI"
            >
              <Sparkles className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" aria-hidden="true" />
              <span className="hidden sm:inline">Ask AI</span>
            </button>
            <ThemeToggle />
            {role !== "super_admin" && (
              <Link href={`${roleMeta.dashboardPath}/notices`} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors" aria-label="Notices">
                <Bell className="h-4 w-4" />
              </Link>
            )}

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
        <main className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">{children}</main>
      </div>

      {/* ── Mobile Bottom Navigation Bar ── */}
      {navItems.length > 0 && (
        <nav
          aria-label="Mobile quick navigation"
          className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-border bg-card/95 px-1 py-1.5 backdrop-blur-md lg:hidden print:hidden"
        >
          {navItems.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== roleMeta.dashboardPath && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-1 text-[10px] font-medium transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}

      <SchoolAssistantDrawer role={role} open={aiOpen} onOpenChange={setAiOpen} />

      <Dialog open={cmdOpen} onClose={() => setCmdOpen(false)} title="Quick Navigation">
        <div className="space-y-3">
          <Input
            autoFocus
            value={cmdQuery}
            onChange={(e) => setCmdQuery(e.target.value)}
            placeholder="Search pages (e.g. Diary, Attendance, Marks, Profile)..."
            aria-label="Quick navigation search"
          />
          <div className="max-h-64 overflow-y-auto divide-y divide-border rounded-xl border border-border">
            {commandLinks.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => {
                  setCmdOpen(false);
                  router.push(item.href);
                }}
                className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors hover:bg-secondary cursor-pointer"
              >
                <span className="font-medium text-foreground">{item.label}</span>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  {item.group}
                  <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setCmdOpen(false);
                setAiOpen(true);
              }}
              className="flex w-full items-center justify-between bg-violet-500/[0.06] px-4 py-2.5 text-left text-sm transition-colors hover:bg-violet-500/10 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 font-semibold text-foreground">
                <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                Ask School Diary AI
              </span>
              <span className="text-xs font-medium text-violet-600 dark:text-violet-300">Assistant</span>
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
