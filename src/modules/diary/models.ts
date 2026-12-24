import mongoose, { Schema, type InferSchemaType } from "mongoose";

const attachmentSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    name: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
  },
  { _id: false }
);

const diaryEntrySchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AcademicSession", required: true },
    classId: { type: Schema.Types.ObjectId, ref: "SchoolClass", required: true },
    sectionId: { type: Schema.Types.ObjectId, ref: "Section", required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
    teacherId: { type: Schema.Types.ObjectId, ref: "Teacher", required: true },
    dateKey: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    title: { type: String, required: true, trim: true },
    classwork: { type: String, trim: true },
    homework: { type: String, trim: true },
    lessonNotes: { type: String, trim: true },
    dueDate: { type: Date },
    attachments: [attachmentSchema],
  },
  { timestamps: true }
);

diaryEntrySchema.index({ schoolId: 1, classId: 1, sectionId: 1, dateKey: -1 });
diaryEntrySchema.index({ schoolId: 1, teacherId: 1, dateKey: -1 });

export type DiaryEntryDoc = InferSchemaType<typeof diaryEntrySchema>;

export const DiaryEntryModel =
  mongoose.models.DiaryEntry || mongoose.model("DiaryEntry", diaryEntrySchema);
