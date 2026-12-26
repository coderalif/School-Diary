import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { LoadingState } from "@/components/ui/states";
import { requireRoleLayout } from "@/modules/identity/layout-guard";
import type { V1Role } from "@/modules/identity/models";
import type { UserRole } from "@/types/roles";

interface RoleShellGuardProps {
  uiRole: UserRole;
  allowedRoles: V1Role[];
  children: React.ReactNode;
}

async function AuthenticatedRoleShell({
  uiRole,
  allowedRoles,
  children,
}: RoleShellGuardProps) {
  const session = await requireRoleLayout(allowedRoles);

  return (
    <DashboardShell
      role={uiRole}
      userName={session.name}
      userEmail={session.email ?? session.phone ?? ""}
      avatarUrl={session.avatarUrl}
    >
      {children}
    </DashboardShell>
  );
}

/**
 * Wraps the server-side session/role check in Suspense to comply with Next.js 16 Cache Components.
 */
export function RoleShellGuard({
  uiRole,
  allowedRoles,
  children,
}: RoleShellGuardProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center p-6">
          <LoadingState message="Verifying school session..." />
        </div>
      }
    >
      <AuthenticatedRoleShell uiRole={uiRole} allowedRoles={allowedRoles}>
        {children}
      </AuthenticatedRoleShell>
    </Suspense>
  );
}
