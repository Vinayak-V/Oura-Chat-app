import mongoose from "mongoose";

/**
 * Basic User schema (beginner-friendly)
 * - We store a password hash, never the plain password.
 * - `email` is unique and used to login.
 */
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true }
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);


