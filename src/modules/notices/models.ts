import mongoose, { Schema, type InferSchemaType } from "mongoose";

export const NOTICE_AUDIENCES = [
  "ALL",
  "TEACHER",
  "STUDENT",
  "PARENT",
  "ACCOUNTANT",
  "CLASS",
] as const;

export const DELIVERY_STATUSES = ["QUEUED", "SENT", "FAILED"] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

const schoolNoticeSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
    audience: { type: String, enum: NOTICE_AUDIENCES, default: "ALL", required: true },
    targetClassId: { type: Schema.Types.ObjectId, ref: "AcademicClass" },
    targetSectionId: { type: Schema.Types.ObjectId, ref: "AcademicSection" },
    channel: { type: String, enum: ["IN_APP", "EMAIL", "SMS"], default: "IN_APP" },
    deliveryStatus: {
      type: String,
      enum: DELIVERY_STATUSES,
      default: "QUEUED",
      required: true,
    },
    deliveryError: { type: String },
    authorId: { type: Schema.Types.ObjectId, ref: "IdentityUser", required: true },
    isPinned: { type: Boolean, default: false },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: "school_notices" }
);

schoolNoticeSchema.index({ schoolId: 1, publishedAt: -1 });
schoolNoticeSchema.index({ schoolId: 1, audience: 1, publishedAt: -1 });

export type SchoolNoticeDoc = InferSchemaType<typeof schoolNoticeSchema>;

export const SchoolNoticeModel =
  mongoose.models.SchoolNotice ||
  mongoose.model("SchoolNotice", schoolNoticeSchema);
