import mongoose from "mongoose";

/**
 * User document: password is hashed; interest vector is stored only as Paillier ciphertexts.
 */
const encryptedComponentSchema = new mongoose.Schema(
  {
    ciphertext: { type: String, required: true },
    exponent: { type: String, required: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    displayName: { type: String, default: "" },
    /** Paillier ciphertexts for each interest dimension */
    encryptedVector: { type: [encryptedComponentSchema], default: [] },
    /** E(value^2) per dimension — used for SSED */
    encryptedSquares: { type: [encryptedComponentSchema], default: [] },
    /** Plaintext keys for UX only (e.g. cricket, music); same order as INTEREST_ORDER → vector */
    interestKeys: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);
