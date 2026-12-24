import { z } from "zod";

export const gradingRuleSchema = z.object({
  minPercentage: z.coerce.number().min(0).max(100),
  maxPercentage: z.coerce.number().min(0).max(100),
  grade: z.string().trim().min(1).max(10),
  gradePoint: z.coerce.number().min(0).max(5),
});

export const createGradingPolicySchema = z.object({
  name: z.string().trim().min(2).max(80),
  rules: z.array(gradingRuleSchema).min(1, "At least one grading rule is required"),
});

export const createExamSchema = z
  .object({
    sessionId: z.string().trim().min(1),
    name: z.string().trim().min(2).max(100),
    examType: z.enum(["class_test", "half_yearly", "final", "model_test"]),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    gradingScale: z.array(gradingRuleSchema).min(1),
  })
  .refine((d) => d.endDate >= d.startDate, {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });

export const enterMarksSchema = z.object({
  examId: z.string().trim().min(1),
  sessionId: z.string().trim().min(1),
  classId: z.string().trim().min(1),
  subjectId: z.string().trim().min(1),
  maxMarks: z.coerce.number().positive().max(1000),
  passMarks: z.coerce.number().min(0).max(1000),
  entries: z
    .array(
      z.object({
        studentId: z.string().trim().min(1),
        obtainedMarks: z.coerce.number().min(0).max(1000),
        isAbsent: z.boolean().optional().default(false),
      })
    )
    .min(1),
});
