import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI!;

let cached = (global as any).mongoose || { conn: null, promise: null };
(global as any).mongoose = cached;

export async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 30000
    }).catch(err => {
      // A rejected promise cached here would otherwise stick around for the
      // lifetime of this warm serverless instance — every request after a
      // transient failure (a network blip, a not-yet-propagated Atlas
      // allowlist change) would keep replaying that same stale rejection
      // forever instead of getting a chance to retry once the real problem
      // clears. Clearing it here means the next call starts a fresh attempt.
      cached.promise = null;
      throw err;
    });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}