import { RoleShellGuard } from "@/components/layout/role-shell-guard";

export default function SchoolAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShellGuard uiRole="school_admin" allowedRoles={["SCHOOL_ADMIN"]}>
      {children}
    </RoleShellGuard>
  );
}
