import "server-only";
import mongoose from "mongoose";
import { AppError } from "@/lib/errors";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};

const cache: MongooseCache = globalForMongoose.mongooseCache ?? {
  conn: null,
  promise: null,
};
globalForMongoose.mongooseCache = cache;

export async function connectDB(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new AppError(
      "The database is not configured. Set MONGODB_URI and restart the server.",
      500,
      "DB_CONFIG",
    );
  }

  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, { bufferCommands: false }).then((connection) => {
      cache.conn = connection;
      return connection;
    });
  }

  try {
    return await cache.promise;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
}
