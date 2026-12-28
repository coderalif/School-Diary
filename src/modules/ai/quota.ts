import mongoose, { Schema } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { toDhakaDateKey } from "@/lib/config/bd";
import { RateLimitError } from "@/modules/identity/service";

const aiQuotaSchema = new Schema(
  {
    key: { type: String, required: true },
    dateKey: { type: String, required: true },
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: false, collection: "ai_quotas" }
);

aiQuotaSchema.index({ key: 1, dateKey: 1 }, { unique: true });
aiQuotaSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const aiAuditSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    actorUserId: { type: Schema.Types.ObjectId, ref: "IdentityUser", required: true },
    agentName: { type: String, required: true },
    mode: { type: String, enum: ["live", "fallback"], required: true },
    provider: { type: String },
    model: { type: String },
    durationMs: { type: Number, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "ai_audit_logs" }
);

aiAuditSchema.index({ schoolId: 1, createdAt: -1 });

const AiQuotaModel =
  mongoose.models.AiQuota || mongoose.model("AiQuota", aiQuotaSchema);
const AiAuditModel =
  mongoose.models.AiAudit || mongoose.model("AiAudit", aiAuditSchema);

function secondsUntilDhakaMidnight(): number {
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  return Math.max(60, Math.floor((tomorrow.getTime() - now.getTime()) / 1000));
}

/**
 * Atomically reserves 1 per-user and 1 global daily AI quota unit in MongoDB.
 * Throws RateLimitError (429) if either daily cap is exceeded.
 */
export async function reserveAiQuota(userId: string): Promise<void> {
  await connectDB();
  const dateKey = toDhakaDateKey();
  const expiresAt = new Date(Date.now() + 36 * 60 * 60 * 1000);

  const userLimit = Math.max(1, Number(process.env.AI_PER_USER_DAILY_LIMIT || "40"));
  const globalLimit = Math.max(1, Number(process.env.AI_GLOBAL_DAILY_LIMIT || "300"));

  const userCounter = await AiQuotaModel.findOneAndUpdate(
    { key: `user:${userId}`, dateKey },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
    { upsert: true, new: true }
  ).lean();

  if (userCounter && userCounter.count > userLimit) {
    throw new RateLimitError(secondsUntilDhakaMidnight());
  }

  const globalCounter = await AiQuotaModel.findOneAndUpdate(
    { key: "global", dateKey },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
    { upsert: true, new: true }
  ).lean();

  if (globalCounter && globalCounter.count > globalLimit) {
    throw new RateLimitError(secondsUntilDhakaMidnight());
  }
}

/**
 * Records safe AI run metadata (no raw prompts, student PII, or API keys).
 */
export async function writeAiAuditLog(entry: {
  schoolId: string;
  actorUserId: string;
  agentName: string;
  mode: "live" | "fallback";
  provider?: string;
  model?: string;
  durationMs: number;
}): Promise<void> {
  await connectDB();
  await AiAuditModel.create(entry);
}
