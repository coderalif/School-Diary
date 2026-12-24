import { z } from "zod";
import { toDhakaDateKey } from "../../lib/config/bd.ts";

export { toDhakaDateKey };

export const markAttendanceSchema = z.object({
  sessionId: z.string().trim().min(1, "Academic session is required"),
  classId: z.string().trim().min(1, "Class is required"),
  sectionId: z.string().trim().min(1, "Section is required"),
  dateKey: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD (Asia/Dhaka)"),
  entries: z
    .array(
      z.object({
        studentId: z.string().trim().min(1),
        status: z.enum(["PRESENT", "ABSENT", "LATE", "EXCUSED"]),
        remarks: z.string().trim().max(200).optional(),
      })
    )
    .min(1, "At least one student attendance entry is required"),
});

export type MarkAttendanceInput = z.infer<typeof markAttendanceSchema>;
