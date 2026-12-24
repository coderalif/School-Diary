import mongoose, { Schema, type InferSchemaType } from "mongoose";
import { BD_PHONE_REGEX } from "@/lib/utils";

const studentSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    admissionNumber: { type: String, required: true, trim: true },
    studentId: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, trim: true },
    dob: { type: Date, required: true },
    gender: { type: String, enum: ["male", "female", "other"], required: true },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    },
    photoUrl: { type: String },
    address: { type: String, trim: true },
    addressBn: { type: String, trim: true },
    guardianIds: [{ type: Schema.Types.ObjectId, ref: "Guardian" }],
    currentSessionId: { type: Schema.Types.ObjectId, ref: "AcademicSession", required: true },
    currentClassId: { type: Schema.Types.ObjectId, ref: "SchoolClass", required: true },
    currentSectionId: { type: Schema.Types.ObjectId, ref: "Section", required: true },
    rollNumber: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ["active", "promoted", "transferred", "withdrawn"],
      default: "active",
    },
  },
  { timestamps: true }
);

studentSchema.index({ schoolId: 1, admissionNumber: 1 }, { unique: true });
studentSchema.index({ schoolId: 1, studentId: 1 }, { unique: true });
studentSchema.index({
  schoolId: 1,
  currentSessionId: 1,
  currentClassId: 1,
  currentSectionId: 1,
  status: 1,
});

const guardianSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, trim: true },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: [BD_PHONE_REGEX, "Phone must be a valid +880 Bangladesh number"],
    },
    email: { type: String, lowercase: true, trim: true },
    relation: {
      type: String,
      enum: ["father", "mother", "guardian"],
      required: true,
    },
    studentIds: [{ type: Schema.Types.ObjectId, ref: "Student" }],
  },
  { timestamps: true }
);

guardianSchema.index({ schoolId: 1, phone: 1 });
guardianSchema.index({ schoolId: 1, userId: 1 });

export type StudentDoc = InferSchemaType<typeof studentSchema>;
export type GuardianDoc = InferSchemaType<typeof guardianSchema>;

export const StudentModel =
  mongoose.models.Student || mongoose.model("Student", studentSchema);
export const GuardianModel =
  mongoose.models.Guardian || mongoose.model("Guardian", guardianSchema);
