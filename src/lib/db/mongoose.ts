import dns from "node:dns";
import mongoose, { type ClientSession } from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.mongooseCache ?? {
  conn: null,
  promise: null,
};

if (!globalThis.mongooseCache) {
  globalThis.mongooseCache = cached;
}

/**
 * Connects to MongoDB Atlas using a global connection cache.
 * Why cached: Next.js dev hot-reloads and serverless invocations would otherwise open
 * duplicate connections and exhaust the MongoDB Atlas connection pool.
 */
export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not defined.");
  }

  if (!cached.promise) {
    // why: Some Windows setups leave Node's c-ares DNS resolver on loopback (127.0.0.1/::1),
    // causing mongodb+srv:// SRV lookups to fail with ECONNREFUSED even when system DNS works.
    if (
      process.platform === "win32" &&
      uri.startsWith("mongodb+srv://") &&
      dns.getServers().every((server) => server === "127.0.0.1" || server === "::1")
    ) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
    }

    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
      maxPoolSize: 10,
      dbName: process.env.MONGODB_DB_NAME || "school_diary",
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

/**
 * Runs multi-document database mutations inside an atomic MongoDB transaction.
 * Why required: operations like Student Admission + Enrollment or Invoice + Payment
 * must either commit together or roll back completely to preserve ledger integrity.
 */
export async function withTransaction<T>(
  operation: (session: ClientSession) => Promise<T>
): Promise<T> {
  await connectDB();
  const session = await mongoose.startSession();

  try {
    let result: T;
    await session.withTransaction(async () => {
      result = await operation(session);
    });
    return result!;
  } finally {
    await session.endSession();
  }
}
