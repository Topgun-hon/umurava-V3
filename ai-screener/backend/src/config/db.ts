/**
 * MongoDB Connection Config
 * Uses Mongoose for ODM — connects once and reuses the connection pool.
 */

import mongoose from "mongoose";

export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/ai-screener";

  mongoose.connection.on("connected", () =>
    console.log("✅ MongoDB connected successfully")
  );
  mongoose.connection.on("error", (err) =>
    console.error("❌ MongoDB connection error:", err)
  );
  mongoose.connection.on("disconnected", () =>
    console.warn("⚠️  MongoDB disconnected")
  );

  await mongoose.connect(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });
}

export default mongoose;
