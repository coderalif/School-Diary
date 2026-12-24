import mongoose, { Schema, type InferSchemaType } from "mongoose";
import { BD_PHONE_REGEX } from "@/lib/utils";

const teacherSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    employeeId: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, trim: true },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: [BD_PHONE_REGEX, "Phone must be a valid +880 Bangladesh number"],
    },
    qualification: { type: String, trim: true },
    designation: { type: String, default: "Assistant Teacher", trim: true },
    assignedSubjectIds: [{ type: Schema.Types.ObjectId, ref: "Subject" }],
    assignedClassIds: [{ type: Schema.Types.ObjectId, ref: "SchoolClass" }],
    employmentStatus: {
      type: String,
      enum: ["active", "on_leave", "resigned"],
      default: "active",
    },
  },
  { timestamps: true }
);

teacherSchema.index({ schoolId: 1, employeeId: 1 }, { unique: true });
teacherSchema.index({ schoolId: 1, userId: 1 }, { unique: true });

export type TeacherDoc = InferSchemaType<typeof teacherSchema>;

export const TeacherModel =
  mongoose.models.Teacher || mongoose.model("Teacher", teacherSchema);
