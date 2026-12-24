import { RoleShellGuard } from "@/components/layout/role-shell-guard";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShellGuard uiRole="student" allowedRoles={["STUDENT"]}>
      {children}
    </RoleShellGuard>
  );
}
