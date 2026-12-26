import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { LoadingState } from "@/components/ui/states";
import { ProfileWorkspace } from "@/features/profile/profile-workspace";
import type { V1Role } from "@/modules/identity/models";
import { getOptionalSession } from "@/modules/identity/policy";
import { ROLE_HOME_PATH } from "@/modules/identity/service";
import type { UserRole } from "@/types/roles";

const V1_TO_UI_ROLE: Record<V1Role, UserRole> = {
  SUPER_ADMIN: "super_admin",
  SCHOOL_ADMIN: "school_admin",
  TEACHER: "teacher",
  ACCOUNTANT: "accountant",
  PARENT: "parent",
  STUDENT: "student",
};

async function AuthenticatedProfilePage() {
  const session = await getOptionalSession();
  if (!session) {
    redirect("/login");
  }

  const uiRole = V1_TO_UI_ROLE[session.role];
  const dashboardHref = ROLE_HOME_PATH[session.role];

  return (
    <DashboardShell
      role={uiRole}
      userName={session.name}
      userEmail={session.email ?? session.phone ?? ""}
      avatarUrl={session.avatarUrl}
    >
      <ProfileWorkspace dashboardHref={dashboardHref} />
    </DashboardShell>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center p-6">
          <LoadingState message="Loading profile..." />
        </div>
      }
    >
      <AuthenticatedProfilePage />
    </Suspense>
  );
}
