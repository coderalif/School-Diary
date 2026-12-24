import { redirect } from "next/navigation";
import { getOptionalSession } from "@/modules/identity/policy";
import { type V1Role } from "@/modules/identity/models";
import { ROLE_HOME_PATH } from "@/modules/identity/service";

/**
 * Server-side App Router guard for role-specific layouts.
 * Unauthenticated users redirect to /login; wrong-role users redirect to their own portal.
 */
export async function requireRoleLayout(allowedRoles: V1Role[]) {
  const session = await getOptionalSession();
  if (!session) {
    redirect("/login");
  }
  if (!allowedRoles.includes(session.role)) {
    redirect(ROLE_HOME_PATH[session.role]);
  }
  return session;
}
