import { z } from "zod";
import { BD_SCHOOL_DAYS, type SchoolDay } from "./routine-models.ts";

export const createRoutineSlotSchema = z
  .object({
    sessionId: z.string().trim().min(1),
    classId: z.string().trim().min(1),
    sectionId: z.string().trim().min(1),
    dayOfWeek: z.enum(BD_SCHOOL_DAYS),
    periodNo: z.coerce.number().int().min(1).max(12),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
    subjectId: z.string().trim().min(1),
    teacherId: z.string().trim().min(1),
    roomNo: z.string().trim().min(1).max(30),
  })
  .refine((d) => d.endTime > d.startTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

export interface RoutineSlotCandidate {
  dayOfWeek: SchoolDay;
  startTime: string;
  endTime: string;
  teacherId: string;
  roomNo: string;
  classId: string;
  sectionId: string;
}

export interface RoutineConflict {
  type: "TEACHER_CONFLICT" | "ROOM_CONFLICT" | "SECTION_CONFLICT";
  message: string;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Pure server-side conflict detector for class routines.
 * Two periods overlap iff existingStart < newEnd && existingEnd > newStart
 * (back-to-back periods like 08:00-08:45 and 08:45-09:30 do NOT conflict).
 */
export function detectRoutineConflicts(
  candidate: RoutineSlotCandidate,
  existingSlots: RoutineSlotCandidate[]
): RoutineConflict[] {
  const conflicts: RoutineConflict[] = [];
  const newStart = toMinutes(candidate.startTime);
  const newEnd = toMinutes(candidate.endTime);

  for (const slot of existingSlots) {
    if (slot.dayOfWeek !== candidate.dayOfWeek) continue;

    const existingStart = toMinutes(slot.startTime);
    const existingEnd = toMinutes(slot.endTime);
    const overlaps = existingStart < newEnd && existingEnd > newStart;
    if (!overlaps) continue;

    if (slot.teacherId === candidate.teacherId) {
      conflicts.push({
        type: "TEACHER_CONFLICT",
        message: `Teacher is already scheduled on ${slot.dayOfWeek} (${slot.startTime}–${slot.endTime}).`,
      });
    }

    if (slot.roomNo.toLowerCase() === candidate.roomNo.toLowerCase()) {
      conflicts.push({
        type: "ROOM_CONFLICT",
        message: `Room ${slot.roomNo} is already occupied on ${slot.dayOfWeek} (${slot.startTime}–${slot.endTime}).`,
      });
    }

    if (
      slot.classId === candidate.classId &&
      slot.sectionId === candidate.sectionId
    ) {
      conflicts.push({
        type: "SECTION_CONFLICT",
        message: `This class/section already has a period on ${slot.dayOfWeek} (${slot.startTime}–${slot.endTime}).`,
      });
    }
  }

  return conflicts;
}
