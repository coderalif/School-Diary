import mongoose, { Schema, type InferSchemaType } from "mongoose";
import { BD_PHONE_REGEX } from "@/lib/utils";

const schoolProfileSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    address: {
      division: { type: String, trim: true },
      district: { type: String, trim: true },
      upazila: { type: String, trim: true },
      street: { type: String, trim: true },
      streetBn: { type: String, trim: true },
    },
    phone: {
      type: String,
      trim: true,
      match: [BD_PHONE_REGEX, "Phone must be a valid +880 Bangladesh number"],
    },
    email: { type: String, lowercase: true, trim: true },
    logoUrl: { type: String, trim: true },
    timezone: { type: String, default: "Asia/Dhaka", immutable: true },
    currency: { type: String, default: "BDT", immutable: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "schools" }
);

const academicSessionSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    name: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isCurrent: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "academic_sessions" }
);

academicSessionSchema.index({ schoolId: 1, name: 1 }, { unique: true });
academicSessionSchema.index({ schoolId: 1, isCurrent: 1 });

const shiftSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, trim: true },
    startTime: { type: String, required: true, match: /^\d{2}:\d{2}$/ },
    endTime: { type: String, required: true, match: /^\d{2}:\d{2}$/ },
  },
  { timestamps: true, collection: "shifts" }
);

shiftSchema.index({ schoolId: 1, name: 1 }, { unique: true });

const academicClassSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, trim: true },
    numericOrder: { type: Number, required: true, min: 0, max: 20 },
  },
  { timestamps: true, collection: "academic_classes" }
);

academicClassSchema.index({ schoolId: 1, name: 1 }, { unique: true });
academicClassSchema.index({ schoolId: 1, numericOrder: 1 });

const academicSectionSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AcademicSession", required: true },
    classId: { type: Schema.Types.ObjectId, ref: "AcademicClass", required: true },
    shiftId: { type: Schema.Types.ObjectId, ref: "Shift" },
    name: { type: String, required: true, trim: true },
    capacity: { type: Number, default: 40, min: 1, max: 200 },
  },
  { timestamps: true, collection: "academic_sections" }
);

// Enforces unique section names per school, academic session, and class.
academicSectionSchema.index(
  { schoolId: 1, sessionId: 1, classId: 1, name: 1 },
  { unique: true }
);

const academicSubjectSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    classId: { type: Schema.Types.ObjectId, ref: "AcademicClass", required: true },
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, trim: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    isOptional: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "academic_subjects" }
);

academicSubjectSchema.index({ schoolId: 1, classId: 1, code: 1 }, { unique: true });

const holidaySchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AcademicSession", required: true },
    title: { type: String, required: true, trim: true },
    titleBn: { type: String, trim: true },
    type: { type: String, enum: ["government", "school"], default: "school" },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
  },
  { timestamps: true, collection: "holidays" }
);

holidaySchema.index({ schoolId: 1, sessionId: 1, startDate: 1 });

export type SchoolProfileDoc = InferSchemaType<typeof schoolProfileSchema>;
export type AcademicSessionDoc = InferSchemaType<typeof academicSessionSchema>;
export type ShiftDoc = InferSchemaType<typeof shiftSchema>;
export type AcademicClassDoc = InferSchemaType<typeof academicClassSchema>;
export type AcademicSectionDoc = InferSchemaType<typeof academicSectionSchema>;
export type AcademicSubjectDoc = InferSchemaType<typeof academicSubjectSchema>;
export type HolidayDoc = InferSchemaType<typeof holidaySchema>;

export const SchoolProfileModel =
  mongoose.models.SchoolProfile ||
  mongoose.model("SchoolProfile", schoolProfileSchema);

export const AcademicSessionRecordModel =
  mongoose.models.AcademicSessionRecord ||
  mongoose.model("AcademicSessionRecord", academicSessionSchema);

export const ShiftModel =
  mongoose.models.Shift || mongoose.model("Shift", shiftSchema);

export const AcademicClassModel =
  mongoose.models.AcademicClass ||
  mongoose.model("AcademicClass", academicClassSchema);

export const AcademicSectionModel =
  mongoose.models.AcademicSection ||
  mongoose.model("AcademicSection", academicSectionSchema);

export const AcademicSubjectModel =
  mongoose.models.AcademicSubject ||
  mongoose.model("AcademicSubject", academicSubjectSchema);

export const HolidayModel =
  mongoose.models.Holiday || mongoose.model("Holiday", holidaySchema);
