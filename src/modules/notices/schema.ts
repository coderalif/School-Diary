import { z } from "zod";
import { NOTICE_AUDIENCES } from "./models.ts";

export const createNoticeSchema = z.object({
  title: z.string().trim().min(2, "Notice title is required").max(160),
  content: z.string().trim().min(3, "Notice content is required").max(4000),
  audience: z.enum(NOTICE_AUDIENCES).default("ALL"),
  targetClassId: z.string().trim().optional(),
  targetSectionId: z.string().trim().optional(),
  channel: z.enum(["IN_APP", "EMAIL", "SMS"]).default("IN_APP"),
  isPinned: z.boolean().optional().default(false),
  publishedAt: z.coerce.date().optional(),
});

export type CreateNoticeInput = z.infer<typeof createNoticeSchema>;
