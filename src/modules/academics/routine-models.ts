import mongoose, { Schema, type InferSchemaType } from "mongoose";

export const BD_SCHOOL_DAYS = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
] as const;
export type SchoolDay = (typeof BD_SCHOOL_DAYS)[number];

const routineSlotSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AcademicSession", required: true },
    classId: { type: Schema.Types.ObjectId, ref: "AcademicClass", required: true },
    sectionId: { type: Schema.Types.ObjectId, ref: "AcademicSection", required: true },
    dayOfWeek: { type: String, enum: BD_SCHOOL_DAYS, required: true },
    periodNo: { type: Number, required: true, min: 1, max: 12 },
    startTime: { type: String, required: true, match: /^\d{2}:\d{2}$/ },
    endTime: { type: String, required: true, match: /^\d{2}:\d{2}$/ },
    subjectId: { type: Schema.Types.ObjectId, ref: "AcademicSubject", required: true },
    teacherId: { type: Schema.Types.ObjectId, ref: "TeacherProfile", required: true },
    roomNo: { type: String, required: true, trim: true },
  },
  { timestamps: true, collection: "class_routines" }
);

routineSlotSchema.index({
  schoolId: 1,
  sessionId: 1,
  classId: 1,
  sectionId: 1,
  dayOfWeek: 1,
  periodNo: 1,
});
routineSlotSchema.index({ schoolId: 1, sessionId: 1, dayOfWeek: 1, teacherId: 1 });
routineSlotSchema.index({ schoolId: 1, sessionId: 1, dayOfWeek: 1, roomNo: 1 });

export type RoutineSlotDoc = InferSchemaType<typeof routineSlotSchema>;

export const RoutineSlotModel =
  mongoose.models.RoutineSlot || mongoose.model("RoutineSlot", routineSlotSchema);
