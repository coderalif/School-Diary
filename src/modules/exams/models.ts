import mongoose, { Schema, type InferSchemaType } from "mongoose";

const gradingRuleSchema = new Schema(
  {
    minPercentage: { type: Number, required: true, min: 0, max: 100 },
    maxPercentage: { type: Number, required: true, min: 0, max: 100 },
    grade: { type: String, required: true, trim: true },
    gradePoint: { type: Number, required: true, min: 0, max: 5 },
  },
  { _id: false }
);

const examSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AcademicSession", required: true },
    name: { type: String, required: true, trim: true },
    examType: {
      type: String,
      enum: ["class_test", "half_yearly", "final", "model_test"],
      required: true,
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isPublished: { type: Boolean, default: false },
    gradingScale: [gradingRuleSchema],
  },
  { timestamps: true }
);

examSchema.index({ schoolId: 1, sessionId: 1, isPublished: 1 });

const markSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    examId: { type: Schema.Types.ObjectId, ref: "Exam", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AcademicSession", required: true },
    classId: { type: Schema.Types.ObjectId, ref: "SchoolClass", required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
    studentId: { type: Schema.Types.ObjectId, ref: "Student", required: true },
    obtainedMarks: { type: Number, required: true, min: 0 },
    maxMarks: { type: Number, required: true, min: 1 },
    passMarks: { type: Number, required: true, min: 0 },
    grade: { type: String, required: true },
    gradePoint: { type: Number, required: true, min: 0 },
    isAbsent: { type: Boolean, default: false },
    enteredBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// Prevent duplicate marks for the same student, subject, and exam inside a school.
markSchema.index({ schoolId: 1, examId: 1, subjectId: 1, studentId: 1 }, { unique: true });

export type ExamDoc = InferSchemaType<typeof examSchema>;
export type MarkDoc = InferSchemaType<typeof markSchema>;

export const ExamModel = mongoose.models.Exam || mongoose.model("Exam", examSchema);
export const MarkModel = mongoose.models.Mark || mongoose.model("Mark", markSchema);
