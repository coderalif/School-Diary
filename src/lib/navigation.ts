import {
  Bell,
  BookOpen,
  Building2,
  CalendarCheck,
  Clock,
  CreditCard,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  LayoutDashboard,
  NotebookPen,
  Users,
  type LucideIcon,
} from "lucide-react";
import { type UserRole } from "@/types/roles";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

/**
 * Role-scoped sidebar navigation capped at <= 8 single-word items per role.
 * Every route maps to an implemented v1 page.
 */
export const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  super_admin: [
    { label: "Overview", href: "/super-admin", icon: LayoutDashboard },
  ],
  school_admin: [
    { label: "Overview", href: "/admin", icon: LayoutDashboard },
    { label: "Academics", href: "/admin/academics", icon: Building2 },
    { label: "Students", href: "/admin/students", icon: GraduationCap },
    { label: "Teachers", href: "/admin/teachers", icon: Users },
    { label: "Attendance", href: "/admin/attendance", icon: CalendarCheck },
    { label: "Diary", href: "/admin/diary", icon: NotebookPen },
    { label: "Exams", href: "/admin/exams", icon: FileSpreadsheet },
    { label: "Routine", href: "/admin/routine", icon: Clock },
    { label: "Fees", href: "/admin/finance", icon: CreditCard },
  ],
  teacher: [
    { label: "Overview", href: "/teacher", icon: LayoutDashboard },
    { label: "Attendance", href: "/teacher/attendance", icon: CalendarCheck },
    { label: "Diary", href: "/teacher/diary", icon: NotebookPen },
    { label: "Marks", href: "/teacher/marks", icon: FileSpreadsheet },
    { label: "Routine", href: "/teacher/routine", icon: Clock },
    { label: "Notices", href: "/teacher/notices", icon: Bell },
  ],
  student: [
    { label: "Overview", href: "/student", icon: LayoutDashboard },
    { label: "Diary", href: "/student/diary", icon: NotebookPen },
    { label: "Attendance", href: "/student/attendance", icon: CalendarCheck },
    { label: "Results", href: "/student/results", icon: FileSpreadsheet },
    { label: "Routine", href: "/student/routine", icon: Clock },
    { label: "Notices", href: "/student/notices", icon: Bell },
  ],
  parent: [
    { label: "Overview", href: "/parent", icon: LayoutDashboard },
    { label: "Diary", href: "/parent/diary", icon: NotebookPen },
    { label: "Attendance", href: "/parent/attendance", icon: CalendarCheck },
    { label: "Results", href: "/parent/results", icon: FileSpreadsheet },
    { label: "Fees", href: "/parent/fees", icon: CreditCard },
    { label: "Notices", href: "/parent/notices", icon: Bell },
  ],
  accountant: [
    { label: "Overview", href: "/accountant", icon: LayoutDashboard },
    { label: "Structures", href: "/accountant/fee-structures", icon: FileText },
    { label: "Invoices", href: "/accountant/invoices", icon: FileSpreadsheet },
    { label: "Payments", href: "/accountant/payments", icon: CreditCard },
    { label: "Notices", href: "/accountant/notices", icon: Bell },
  ],
  // Deferred to v2
  principal: [],
  receptionist: [],
  librarian: [],
  activity_coordinator: [],
};

// Re-export BookOpen so icon imports stay explicit if needed
export { BookOpen };
