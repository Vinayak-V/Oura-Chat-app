import crypto from "crypto";
import { verifyAccessToken } from "../utils/jwt.js";
import { Conversation } from "../models/Conversation.js";

function userRoom(userId) {
  return `user:${userId}`;
}

function convoRoom(conversationId) {
  return `conversation:${conversationId}`;
}

// --- Anonymous matching: pool of users waiting for a stranger ---
/** @type {{ socket: import("socket.io").Socket, userId: string }[]} */
const anonymousPool = [];
/** conversationId -> { socketA, socketB } for anonymous rooms */
const anonymousConversations = new Map();

function tryMatchAnonymous(io) {
  while (anonymousPool.length >= 2) {
    const a = anonymousPool.shift();
    const b = anonymousPool.shift();
    if (!a?.socket?.connected || !b?.socket?.connected) {
      if (a?.socket?.connected) anonymousPool.push(a);
      if (b?.socket?.connected) anonymousPool.push(b);
      continue;
    }
    const roomSecret = crypto.randomBytes(32).toString("hex");
    const convo = new Conversation({
      participants: [a.userId, b.userId],
      isAnonymous: true,
      roomSecret,
      active: true,
      lastMessageAt: new Date()
    });
    convo.save().then((saved) => {
      const conversationId = saved._id.toString();
      a.socket.join(convoRoom(conversationId));
      b.socket.join(convoRoom(conversationId));
      a.socket.data.anonymousConversationId = conversationId;
      b.socket.data.anonymousConversationId = conversationId;
      anonymousConversations.set(conversationId, { socketA: a.socket, socketB: b.socket });

      const payload = {
        conversationId,
        roomSecret,
        partner: { id: "anonymous", name: "Anonymous" }
      };
      a.socket.emit("anonymous:matched", payload);
      b.socket.emit("anonymous:matched", payload);
    }).catch((err) => {
      // eslint-disable-next-line no-console
      console.error("Anonymous conversation create failed:", err);
      anonymousPool.push(a);
      anonymousPool.push(b);
    });
  }
}

/**
 * Socket auth strategy (simple):
 * - Client connects with: io(SOCKET_URL, { auth: { token } })
 * - Server verifies JWT on connection
 */
export function registerSocketHandlers(io) {
  io.on("connection", async (socket) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        socket.emit("error", { message: "Missing auth token" });
        return socket.disconnect(true);
      }

      const decoded = verifyAccessToken(token);
      const userId = decoded.userId;
      socket.data.userId = userId;

      socket.join(userRoom(userId));
      socket.emit("auth:ok", { userId });
    } catch (err) {
      socket.emit("error", { message: "Unauthorized socket" });
      return socket.disconnect(true);
    }

    // --- Anonymous chat: join pool to be matched with an online stranger ---
    socket.on("anonymous:join", () => {
      const userId = socket.data.userId;
      if (socket.data.anonymousConversationId) return; // already in a room
      const inPool = anonymousPool.some((e) => e.socket.id === socket.id);
      if (inPool) return;
      anonymousPool.push({ socket, userId });
      tryMatchAnonymous(io);
    });

    /** Skip: leave current anonymous room and get matched with someone else */
    socket.on("anonymous:skip", async (ack) => {
      const conversationId = socket.data.anonymousConversationId;
      if (!conversationId) {
        ack?.({ ok: true });
        return;
      }
      const pair = anonymousConversations.get(conversationId);
      if (!pair) {
        socket.data.anonymousConversationId = null;
        ack?.({ ok: true });
        return;
      }
      const partner = pair.socketA.id === socket.id ? pair.socketB : pair.socketA;
      socket.leave(convoRoom(conversationId));
      partner.leave(convoRoom(conversationId));
      socket.data.anonymousConversationId = null;
      partner.data.anonymousConversationId = null;
      anonymousConversations.delete(conversationId);
      await Conversation.findByIdAndUpdate(conversationId, { active: false });

      partner.emit("anonymous:partner_left", { reason: "skip" });
      if (partner.connected) {
        anonymousPool.push({ socket: partner, userId: partner.data.userId });
      }
      anonymousPool.push({ socket, userId: socket.data.userId });
      tryMatchAnonymous(io);
      ack?.({ ok: true });
    });

    /** Stop: leave room and do not re-join pool */
    socket.on("anonymous:stop", async (ack) => {
      const conversationId = socket.data.anonymousConversationId;
      if (!conversationId) {
        ack?.({ ok: true });
        return;
      }
      const pair = anonymousConversations.get(conversationId);
      if (pair) {
        const partner = pair.socketA.id === socket.id ? pair.socketB : pair.socketA;
        socket.leave(convoRoom(conversationId));
        partner.leave(convoRoom(conversationId));
        socket.data.anonymousConversationId = null;
        partner.data.anonymousConversationId = null;
        anonymousConversations.delete(conversationId);
        await Conversation.findByIdAndUpdate(conversationId, { active: false });
        partner.emit("anonymous:partner_left", { reason: "stop" });
        if (partner.connected) {
          anonymousPool.push({ socket: partner, userId: partner.data.userId });
          tryMatchAnonymous(io);
        }
      } else {
        socket.data.anonymousConversationId = null;
      }
      ack?.({ ok: true });
    });

    socket.on("disconnect", () => {
      const conversationId = socket.data.anonymousConversationId;
      if (conversationId) {
        const pair = anonymousConversations.get(conversationId);
        if (pair) {
          const partner = pair.socketA.id === socket.id ? pair.socketB : pair.socketA;
          partner.leave(convoRoom(conversationId));
          partner.data.anonymousConversationId = null;
          anonymousConversations.delete(conversationId);
          Conversation.findByIdAndUpdate(conversationId, { active: false }).catch(() => {});
          partner.emit("anonymous:partner_left", { reason: "disconnect" });
          if (partner.connected) {
            anonymousPool.push({ socket: partner, userId: partner.data.userId });
            tryMatchAnonymous(io);
          }
        }
      }
      const idx = anonymousPool.findIndex((e) => e.socket.id === socket.id);
      if (idx !== -1) anonymousPool.splice(idx, 1);
    });

    /**
     * conversation:join
     * Client calls this when opening a conversation screen (direct or after anonymous:matched).
     */
    socket.on("conversation:join", async ({ conversationId }, ack) => {
      try {
        const me = socket.data.userId;
        const convo = await Conversation.findById(conversationId).select("_id participants active");
        if (!convo) throw new Error("Conversation not found");
        if (!convo.active) throw new Error("Conversation ended");
        if (!convo.participants.some((id) => String(id) === String(me))) {
          throw new Error("Not allowed");
        }
        socket.join(convoRoom(conversationId));
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, message: err.message || "Join failed" });
      }
    });

    /**
     * message:send
     * Temporary chat: do not persist to DB. Broadcast to conversation room only (visible in session).
     */
    socket.on("message:send", async ({ conversationId, text }, ack) => {
      try {
        const me = socket.data.userId;
        if (!text || !String(text).trim()) throw new Error("Message text is required");

        const convo = await Conversation.findById(conversationId).select("_id participants active");
        if (!convo) throw new Error("Conversation not found");
        if (!convo.active) throw new Error("Conversation ended");
        if (!convo.participants.some((id) => String(id) === String(me))) {
          throw new Error("Not allowed");
        }

        const now = new Date();
        const payload = {
          _id: `temp:${conversationId}:${now.getTime()}:${crypto.randomBytes(4).toString("hex")}`,
          conversationId,
          senderId: me,
          text: String(text).trim(),
          createdAt: now
        };

        io.to(convoRoom(conversationId)).emit("message:new", payload);
        ack?.({ ok: true, message: payload });
      } catch (err) {
        ack?.({ ok: false, message: err.message || "Send failed" });
      }
    });
  });
}


