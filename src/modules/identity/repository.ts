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
};
