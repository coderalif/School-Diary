import { connectDB } from "@/lib/db/mongoose";
import {
  IdentityUserModel,
  MembershipModel,
  SessionModel,
} from "@/modules/identity/models.ts";

export const identityRepository = {
  async findUserForLogin(query: { email?: string; phone?: string }) {
    await connectDB();
    const filter = query.phone ? { phone: query.phone } : { email: query.email };
    return IdentityUserModel.findOne(filter).select("+passwordHash").lean();
  },

  async findActiveMemberships(userId: string) {
    await connectDB();
    return MembershipModel.find({ userId, status: "ACTIVE" }).lean();
  },

  async findActiveMembershipForSchool(userId: string, schoolId: string) {
    await connectDB();
    return MembershipModel.findOne({
      userId,
      schoolId,
      status: "ACTIVE",
    }).lean();
  },

  async createSession(input: {
    tokenHash: string;
    userId: string;
    activeSchoolId: string | null;
    ipAddress?: string;
    userAgent?: string;
    expiresAt: Date;
  }) {
    await connectDB();
    return SessionModel.create(input);
  },

  async deleteSessionByTokenHash(tokenHash: string) {
    await connectDB();
    await SessionModel.deleteOne({ tokenHash });
  },

  async updateSessionSchool(sessionId: string, schoolId: string) {
    await connectDB();
    return SessionModel.findByIdAndUpdate(
      sessionId,
      { $set: { activeSchoolId: schoolId } },
      { new: true }
    ).lean();
  },

  async touchLastLogin(userId: string) {
    await connectDB();
    await IdentityUserModel.updateOne(
      { _id: userId },
      { $set: { lastLoginAt: new Date() } }
    );
  },

  async findUserProfileById(userId: string) {
    await connectDB();
    return IdentityUserModel.findById(userId)
      .select("name nameBn email phone avatarUrl bio lastLoginAt createdAt")
      .lean<{
        _id: unknown;
        name: string;
        nameBn?: string;
        email?: string;
        phone?: string;
        avatarUrl?: string;
        bio?: string;
        lastLoginAt?: Date;
        createdAt?: Date;
      } | null>();
  },

  async findOtherUserByPhone(phone: string, excludeUserId: string) {
    await connectDB();
    return IdentityUserModel.findOne({
      phone,
      _id: { $ne: excludeUserId },
    })
      .select("_id")
      .lean();
  },

  async updateUserProfile(
    userId: string,
    updates: {
      name: string;
      nameBn?: string;
      phone?: string;
      bio?: string;
      avatarUrl?: string;
    }
  ) {
    await connectDB();
    const setFields: Record<string, unknown> = { name: updates.name };
    const unsetFields: Record<string, 1> = {};

    if (updates.nameBn) setFields.nameBn = updates.nameBn;
    else unsetFields.nameBn = 1;

    if (updates.phone) setFields.phone = updates.phone;
    else unsetFields.phone = 1;

    if (updates.bio) setFields.bio = updates.bio;
    else unsetFields.bio = 1;

    if (updates.avatarUrl) setFields.avatarUrl = updates.avatarUrl;
    else unsetFields.avatarUrl = 1;

    const updateDoc: Record<string, unknown> = { $set: setFields };
    if (Object.keys(unsetFields).length > 0) {
      updateDoc.$unset = unsetFields;
    }

    return IdentityUserModel.findByIdAndUpdate(userId, updateDoc, {
      returnDocument: "after",
      runValidators: true,
    })
      .select("name nameBn email phone avatarUrl bio lastLoginAt createdAt")
      .lean<{
        _id: unknown;
        name: string;
        nameBn?: string;
        email?: string;
        phone?: string;
        avatarUrl?: string;
        bio?: string;
        lastLoginAt?: Date;
        createdAt?: Date;
      } | null>();
  },

  async findUserPasswordHashById(userId: string) {
    await connectDB();
    return IdentityUserModel.findById(userId)
      .select("+passwordHash")
      .lean<{ _id: unknown; passwordHash: string } | null>();
  },

  async updateUserPasswordHash(userId: string, passwordHash: string) {
    await connectDB();
    await IdentityUserModel.updateOne({ _id: userId }, { $set: { passwordHash } });
  },
};
