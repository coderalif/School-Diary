import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/login-form";
import type { V1Role } from "@/modules/identity/models";
import { getOptionalSession } from "@/modules/identity/policy";
import { ROLE_HOME_PATH } from "@/modules/identity/service";
import { ROLE_METADATA, type UserRole } from "@/types/roles";

const V1_TO_UI_ROLE: Record<V1Role, UserRole> = {
  SUPER_ADMIN: "super_admin",
  SCHOOL_ADMIN: "school_admin",
  TEACHER: "teacher",
  ACCOUNTANT: "accountant",
  PARENT: "parent",
  STUDENT: "student",
};

async function SessionAwareLogin({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ portal?: string }>;
}) {
  const [session, params] = await Promise.all([
    getOptionalSession(),
    searchParamsPromise,
  ]);

  if (session) {
    const activeUiRole = V1_TO_UI_ROLE[session.role];
    const dashboardHref = ROLE_HOME_PATH[session.role];

    // why: Redirect returning signed-in users directly to their workspace unless switching to a different role portal.
    if (!params.portal || params.portal === activeUiRole) {
      redirect(dashboardHref);
    }

    return (
      <LoginForm
        activeSession={{
          name: session.name,
          roleLabel: ROLE_METADATA[activeUiRole].label,
          dashboardHref,
        }}
      />
    );
  }

  return <LoginForm />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ portal?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background p-6 text-sm text-muted-foreground">
          Loading login portal...
        </div>
      }
    >
      <SessionAwareLogin searchParamsPromise={searchParams} />
    </Suspense>
  );
}
