import mongoose from "mongoose";

/**
 * Connect to MongoDB once at startup.
 */
export async function connectDb(uri) {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  console.log("MongoDB connected");
}
