import { z } from "zod";
import { BD_PHONE_REGEX } from "../../lib/config/bd.ts";

export const updateSchoolProfileSchema = z.object({
  name: z.string().trim().min(2, "School name is required").max(150),
  nameBn: z.string().trim().max(150).optional(),
  phone: z
    .string()
    .trim()
    .regex(BD_PHONE_REGEX, "Phone must be in +8801XXXXXXXXX format")
    .optional()
    .or(z.literal("")),
  email: z.string().trim().email("Invalid email address").optional().or(z.literal("")),
  logoUrl: z.string().trim().url("Logo URL must be a valid URL").optional().or(z.literal("")),
  address: z
    .object({
      division: z.string().trim().max(80).optional(),
      district: z.string().trim().max(80).optional(),
      upazila: z.string().trim().max(80).optional(),
      street: z.string().trim().max(200).optional(),
      streetBn: z.string().trim().max(200).optional(),
    })
    .optional(),
});

export const createSessionSchema = z
  .object({
    name: z.string().trim().min(2, "Session name is required (e.g. 2026)").max(40),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    isCurrent: z.boolean().optional().default(false),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  });

export const createShiftSchema = z.object({
  name: z.string().trim().min(2, "Shift name is required (e.g. Morning)").max(50),
  nameBn: z.string().trim().max(50).optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format (e.g. 08:00)"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format (e.g. 12:30)"),
});

export const createClassSchema = z.object({
  name: z.string().trim().min(1, "Class name is required (e.g. Class 6)").max(60),
  nameBn: z.string().trim().max(60).optional(),
  numericOrder: z.coerce.number().int().min(0).max(20),
});

export const createSectionSchema = z.object({
  sessionId: z.string().trim().min(1, "Academic session is required"),
  classId: z.string().trim().min(1, "Class is required"),
  shiftId: z.string().trim().optional(),
  name: z.string().trim().min(1, "Section name is required (e.g. A)").max(30),
  capacity: z.coerce.number().int().min(1).max(200).default(40),
});

export const createSubjectSchema = z.object({
  classId: z.string().trim().min(1, "Class is required"),
  name: z.string().trim().min(2, "Subject name is required").max(80),
  nameBn: z.string().trim().max(80).optional(),
  code: z.string().trim().min(2, "Subject code is required (e.g. BAN101)").max(20),
  isOptional: z.boolean().optional().default(false),
});

export const createHolidaySchema = z
  .object({
    sessionId: z.string().trim().min(1, "Academic session is required"),
    title: z.string().trim().min(2, "Holiday title is required").max(120),
    titleBn: z.string().trim().max(120).optional(),
    type: z.enum(["government", "school"]).default("school"),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });

export const signUploadSchema = z.object({
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  sizeBytes: z.number().int().positive().max(2 * 1024 * 1024, "Max logo size is 2MB"),
});
