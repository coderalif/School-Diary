import { RoleShellGuard } from "@/components/layout/role-shell-guard";

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleShellGuard uiRole="teacher" allowedRoles={["TEACHER"]}>
      {children}
    </RoleShellGuard>
  );
}
