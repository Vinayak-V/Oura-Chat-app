import mongoose from "mongoose";

/**
 * Message belongs to a conversation and has a sender.
 * We store text only for MVP, but you can extend later (attachments, etc).
 */
const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true
    },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    text: { type: String, required: true, trim: true, maxlength: 2000 }
  },
  { timestamps: true }
);

export const Message = mongoose.model("Message", messageSchema);


