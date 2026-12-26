import mongoose, { Schema, type InferSchemaType } from "mongoose";
import { BD_PHONE_REGEX } from "@/lib/utils";

export const V1_ROLES = [
  "SUPER_ADMIN",
  "SCHOOL_ADMIN",
  "TEACHER",
  "ACCOUNTANT",
  "PARENT",
  "STUDENT",
] as const;

export type V1Role = (typeof V1_ROLES)[number];

export const MEMBERSHIP_STATUSES = ["ACTIVE", "SUSPENDED", "INVITED"] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

const identityUserSchema = new Schema(
  {
    email: {
      type: String,
      lowercase: true,
      trim: true,
      sparse: true,
      unique: true,
    },
    phone: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
      match: [BD_PHONE_REGEX, "Phone must be a valid +880 Bangladesh number"],
    },
    // select: false prevents accidental passwordHash leakage in lean() or populate() queries.
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, trim: true },
    avatarUrl: { type: String, trim: true },
    bio: { type: String, trim: true, maxlength: 240 },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
  },
  { timestamps: true, collection: "users" }
);

const membershipSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "IdentityUser", required: true },
    // Nullable only for platform-scoped SUPER_ADMIN memberships.
    schoolId: { type: Schema.Types.ObjectId, ref: "School", default: null },
    role: { type: String, enum: V1_ROLES, required: true },
    status: {
      type: String,
      enum: MEMBERSHIP_STATUSES,
      default: "ACTIVE",
      required: true,
    },
    linkedStudentIds: [{ type: Schema.Types.ObjectId, ref: "Student" }],
  },
  { timestamps: true, collection: "school_memberships" }
);

membershipSchema.index({ userId: 1, schoolId: 1 }, { unique: true });
membershipSchema.index({ schoolId: 1, role: 1, status: 1 });

const sessionSchema = new Schema(
  {
    // Store SHA-256 hash of the opaque/signed session token so DB read access cannot hijack active sessions.
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: "IdentityUser", required: true },
    activeSchoolId: { type: Schema.Types.ObjectId, ref: "School", default: null },
    ipAddress: { type: String },
    userAgent: { type: String },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "sessions" }
);

// MongoDB TTL index automatically purges expired sessions without a cron job.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.index({ userId: 1 });

export type IdentityUserDoc = InferSchemaType<typeof identityUserSchema>;
export type MembershipDoc = InferSchemaType<typeof membershipSchema>;
export type SessionDoc = InferSchemaType<typeof sessionSchema>;

export const IdentityUserModel =
  mongoose.models.IdentityUser ||
  mongoose.model("IdentityUser", identityUserSchema);

export const MembershipModel =
  mongoose.models.Membership ||
  mongoose.model("Membership", membershipSchema);

export const SessionModel =
  mongoose.models.Session || mongoose.model("Session", sessionSchema);
