import { z } from "zod";
import { normalizeBDPhone } from "../identity/schema.ts";

const bdPhoneSchema = z
  .string()
  .trim()
  .transform((val, ctx) => {
    const normalized = normalizeBDPhone(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Phone must be a valid Bangladesh number (+8801XXXXXXXXX or 01XXXXXXXXX)",
      });
      return z.NEVER;
    }
    return normalized;
  });

export const studentStatusSchema = z.enum([
  "APPLICANT",
  "ACTIVE",
  "PROMOTED",
  "TRANSFERRED",
  "ALUMNI",
]);

export const createStudentSchema = z.object({
  admissionNumber: z.string().trim().min(2).max(40),
  studentId: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  nameBn: z.string().trim().max(120).optional(),
  dob: z.coerce.date(),
  gender: z.enum(["male", "female", "other"]),
  bloodGroup: z
    .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
    .optional(),
  address: z.string().trim().max(250).optional(),
  addressBn: z.string().trim().max(250).optional(),
  status: studentStatusSchema.default("ACTIVE"),
  // Initial Enrollment fields
  sessionId: z.string().trim().min(1, "Academic session is required"),
  classId: z.string().trim().min(1, "Class is required"),
  sectionId: z.string().trim().min(1, "Section is required"),
  rollNo: z.coerce.number().int().min(1).max(500),
  // Optional primary guardian created/linked atomically
  guardian: z
    .object({
      name: z.string().trim().min(2).max(120),
      nameBn: z.string().trim().max(120).optional(),
      phone: bdPhoneSchema,
      relation: z.enum(["father", "mother", "guardian"]),
    })
    .optional(),
});

export const updateStudentSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  nameBn: z.string().trim().max(120).optional(),
  address: z.string().trim().max(250).optional(),
  addressBn: z.string().trim().max(250).optional(),
  status: studentStatusSchema.optional(),
});

export const promoteStudentSchema = z.object({
  targetSessionId: z.string().trim().min(1),
  targetClassId: z.string().trim().min(1),
  targetSectionId: z.string().trim().min(1),
  newRollNo: z.coerce.number().int().min(1).max(500),
});

export const createGuardianSchema = z.object({
  name: z.string().trim().min(2).max(120),
  nameBn: z.string().trim().max(120).optional(),
  phone: bdPhoneSchema,
  email: z.string().trim().email().optional().or(z.literal("")),
  relation: z.enum(["father", "mother", "guardian"]),
  occupation: z.string().trim().max(100).optional(),
  studentIds: z.array(z.string().trim().min(1)).min(1, "Link at least one student"),
});

export const createTeacherSchema = z.object({
  employeeId: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  nameBn: z.string().trim().max(120).optional(),
  phone: bdPhoneSchema,
  email: z.string().trim().email().optional().or(z.literal("")),
  qualification: z.string().trim().max(120).optional(),
  designation: z.string().trim().max(80).default("Assistant Teacher"),
});

export const createTeacherAssignmentSchema = z.object({
  sessionId: z.string().trim().min(1),
  teacherId: z.string().trim().min(1),
  classId: z.string().trim().min(1),
  sectionId: z.string().trim().min(1),
  subjectId: z.string().trim().min(1),
  isClassTeacher: z.boolean().optional().default(false),
});

export const createStaffSchema = z.object({
  employeeId: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  nameBn: z.string().trim().max(120).optional(),
  phone: bdPhoneSchema,
  department: z.string().trim().min(2).max(80),
  designation: z.string().trim().min(2).max(80),
});
