import mongoose, { Schema } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";

const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

const loginAttemptSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: false, collection: "login_attempts" }
);

loginAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const LoginAttemptModel =
  mongoose.models.LoginAttempt ||
  mongoose.model("LoginAttempt", loginAttemptSchema);

function makeKey(ip: string, identifier: string): string {
  return `${ip.trim()}::${identifier.trim().toLowerCase()}`;
}

/**
 * Checks persistent MongoDB TTL login rate limit across serverless instances.
 */
export async function checkPersistentLoginLimit(
  ip: string,
  identifier: string
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  await connectDB();
  const doc = await LoginAttemptModel.findOne({
    key: makeKey(ip, identifier),
    expiresAt: { $gt: new Date() },
  }).lean();

  if (!doc || doc.count < MAX_FAILED_ATTEMPTS) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  return {
    allowed: false,
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((new Date(doc.expiresAt).getTime() - Date.now()) / 1000)
    ),
  };
}

export async function recordPersistentFailedLogin(
  ip: string,
  identifier: string
): Promise<void> {
  await connectDB();
  const expiresAt = new Date(Date.now() + WINDOW_MS);
  await LoginAttemptModel.findOneAndUpdate(
    { key: makeKey(ip, identifier) },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
    { upsert: true }
  );
}

export async function clearPersistentLoginLimit(
  ip: string,
  identifier: string
): Promise<void> {
  await connectDB();
  await LoginAttemptModel.deleteOne({ key: makeKey(ip, identifier) });
}
