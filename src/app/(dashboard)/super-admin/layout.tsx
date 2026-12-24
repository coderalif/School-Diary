import { RoleShellGuard } from "@/components/layout/role-shell-guard";

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShellGuard uiRole="super_admin" allowedRoles={["SUPER_ADMIN"]}>
      {children}
    </RoleShellGuard>
  );
}
