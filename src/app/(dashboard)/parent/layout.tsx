import { RoleShellGuard } from "@/components/layout/role-shell-guard";

export default function ParentLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShellGuard uiRole="parent" allowedRoles={["PARENT"]}>
      {children}
    </RoleShellGuard>
  );
}
