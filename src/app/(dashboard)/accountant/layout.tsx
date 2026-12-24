import { RoleShellGuard } from "@/components/layout/role-shell-guard";

export default function AccountantLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShellGuard uiRole="accountant" allowedRoles={["ACCOUNTANT"]}>
      {children}
    </RoleShellGuard>
  );
}
