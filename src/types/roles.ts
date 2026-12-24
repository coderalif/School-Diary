export const USER_ROLES = [
  "super_admin",
  "school_admin",
  "principal",
  "teacher",
  "student",
  "parent",
  "accountant",
  "receptionist",
  "librarian",
  "activity_coordinator",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export interface RoleMetadata {
  role: UserRole;
  label: string;
  shortLabel: string;
  dashboardPath: string;
  description: string;
}

/**
 * Centralized role definitions used across navigation, dashboard shells, and RBAC guards.
 */
export const ROLE_METADATA: Record<UserRole, RoleMetadata> = {
  super_admin: {
    role: "super_admin",
    label: "Super Admin",
    shortLabel: "Super Admin",
    dashboardPath: "/super-admin",
    description: "Platform-level control across schools, tenants, and system health.",
  },
  school_admin: {
    role: "school_admin",
    label: "School Admin",
    shortLabel: "Admin",
    dashboardPath: "/admin",
    description: "Complete school configuration, users, academics, and operations.",
  },
  principal: {
    role: "principal",
    label: "Principal",
    shortLabel: "Principal",
    dashboardPath: "/principal",
    description: "Academic supervision, leave approvals, results, and school reports.",
  },
  teacher: {
    role: "teacher",
    label: "Teacher",
    shortLabel: "Teacher",
    dashboardPath: "/teacher",
    description: "Daily digital diary, attendance, homework grading, and marks entry.",
  },
  student: {
    role: "student",
    label: "Student",
    shortLabel: "Student",
    dashboardPath: "/student",
    description: "Daily diary, homework submissions, study planner, results, and clubs.",
  },
  parent: {
    role: "parent",
    label: "Parent / Guardian",
    shortLabel: "Parent",
    dashboardPath: "/parent",
    description: "Monitor linked children's attendance, diary, results, and fees.",
  },
  accountant: {
    role: "accountant",
    label: "Accountant",
    shortLabel: "Accountant",
    dashboardPath: "/accountant",
    description: "Fee structures, BDT invoices, payment collection, and due reports.",
  },
  receptionist: {
    role: "receptionist",
    label: "Receptionist",
    shortLabel: "Reception",
    dashboardPath: "/receptionist",
    description: "Student admissions, guardian registration, and front-desk inquiries.",
  },
  librarian: {
    role: "librarian",
    label: "Librarian",
    shortLabel: "Librarian",
    dashboardPath: "/librarian",
    description: "Book catalog, issue/return transactions, and overdue fine tracking.",
  },
  activity_coordinator: {
    role: "activity_coordinator",
    label: "Activity Coordinator",
    shortLabel: "Coordinator",
    dashboardPath: "/coordinator",
    description: "Extra-curricular clubs, school events, participation, and awards.",
  },
};
