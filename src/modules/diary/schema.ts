import { z } from "zod";

export const createDiaryEntrySchema = z.object({
  sessionId: z.string().trim().min(1, "Session is required"),
  classId: z.string().trim().min(1, "Class is required"),
  sectionId: z.string().trim().min(1, "Section is required"),
  subjectId: z.string().trim().min(1, "Subject is required"),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  title: z.string().trim().min(2, "Title is required").max(160),
  classwork: z.string().trim().max(2000).optional(),
  homework: z.string().trim().max(2000).optional(),
  lessonNotes: z.string().trim().max(2000).optional(),
  dueDate: z.coerce.date().optional(),
  attachments: z
    .array(
      z.object({
        url: z.string().url(),
        publicId: z.string().min(1),
        name: z.string().min(1),
        mimeType: z.string().min(1),
        sizeBytes: z.number().int().positive(),
      })
    )
    .max(5)
    .optional(),
});

export type CreateDiaryEntryInput = z.infer<typeof createDiaryEntrySchema>;
