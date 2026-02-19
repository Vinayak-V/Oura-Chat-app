import express from "express";
import mongoose from "mongoose";

import { requireAuth } from "../middleware/auth.js";
import { User } from "../models/User.js";
import { Conversation } from "../models/Conversation.js";
export const chatRouter = express.Router();

chatRouter.use(requireAuth);

/**
 * GET /api/chat/users
 * Sidebar list for starting 1:1 chats.
 */
chatRouter.get("/users", async (req, res, next) => {
  try {
    const me = req.user._id;
    const users = await User.find({ _id: { $ne: me } })
      .select("_id name email")
      .sort({ name: 1 });
    return res.json({ users });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/chat/conversations
 * List my conversations.
 */
chatRouter.get("/conversations", async (req, res, next) => {
  try {
    const me = req.user._id;
    const conversations = await Conversation.find({ participants: me })
      .sort({ lastMessageAt: -1 })
      .populate("participants", "_id name email")
      .lean();

    return res.json({ conversations });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/chat/conversations/with/:userId
 * Create or fetch a 1:1 conversation with another user.
 */
chatRouter.post("/conversations/with/:userId", async (req, res, next) => {
  try {
    const me = req.user._id;
    const otherUserId = req.params.userId;
    if (!mongoose.isValidObjectId(otherUserId)) {
      return res.status(400).json({ message: "Invalid userId" });
    }
    if (String(me) === String(otherUserId)) {
      return res.status(400).json({ message: "Cannot create conversation with yourself" });
    }

    // Ensure other user exists
    const other = await User.findById(otherUserId).select("_id");
    if (!other) return res.status(404).json({ message: "User not found" });

    // Find existing 1:1 conversation (participants exactly [me, other])
    let convo = await Conversation.findOne({
      participants: { $all: [me, otherUserId] },
      $expr: { $eq: [{ $size: "$participants" }, 2] }
    });

    if (!convo) {
      convo = await Conversation.create({
        participants: [me, otherUserId],
        lastMessageAt: new Date()
      });
    }

    const populated = await Conversation.findById(convo._id).populate(
      "participants",
      "_id name email"
    );
    return res.status(201).json({ conversation: populated });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/chat/conversations/:conversationId/messages
 * Temporary chat: messages are not stored; return empty. Messages only visible in session via socket.
 */
chatRouter.get("/conversations/:conversationId/messages", async (req, res, next) => {
  try {
    const me = req.user._id;
    const { conversationId } = req.params;
    if (!mongoose.isValidObjectId(conversationId)) {
      return res.status(400).json({ message: "Invalid conversationId" });
    }

    const convo = await Conversation.findById(conversationId).select("_id participants");
    if (!convo) return res.status(404).json({ message: "Conversation not found" });
    if (!convo.participants.some((id) => String(id) === String(me))) {
      return res.status(403).json({ message: "Not allowed" });
    }

    return res.json({ messages: [] });
  } catch (err) {
    return next(err);
  }
});


