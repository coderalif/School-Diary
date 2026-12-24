import { z } from "zod";
import { normalizeBDPhone } from "../../lib/config/bd.ts";

export { normalizeBDPhone };

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Email or Bangladesh phone number is required")
    .max(160),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

export const switchSchoolSchema = z.object({
  schoolId: z.string().trim().min(1, "Target schoolId is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SwitchSchoolInput = z.infer<typeof switchSchoolSchema>;
