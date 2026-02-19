import mongoose from "mongoose";

/**
 * Conversation = a chat thread.
 * - Regular 1:1: participants length 2, isAnonymous false.
 * - Anonymous 1:1: participants length 2, isAnonymous true, roomSecret for encrypted room.
 */
const conversationSchema = new mongoose.Schema(
  {
    participants: [
      { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
    ],
    lastMessageAt: { type: Date, default: Date.now },
    /** true = anonymous chat (stranger); false = direct chat */
    isAnonymous: { type: Boolean, default: false },
    /** Unique secret for this room; only sent to the two participants (encrypted room) */
    roomSecret: { type: String, default: null },
    /** false when someone skipped/stopped; room is closed */
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1 });
conversationSchema.index({ isAnonymous: 1, active: 1 });

export const Conversation = mongoose.model("Conversation", conversationSchema);


