import mongoose from "mongoose";

/**
 * Undirected edge between two users (sorted ids for uniqueness).
 */
const connectionSchema = new mongoose.Schema(
  {
    userA: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    userB: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true }
);

connectionSchema.index({ userA: 1, userB: 1 }, { unique: true });

export const Connection = mongoose.model("Connection", connectionSchema);
