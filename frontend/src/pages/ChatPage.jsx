import { useEffect, useRef, useState } from "react";
import { createSocket } from "../utils/socket.js";
import { useAuth } from "../state/AuthContext.jsx";
import ChatWindow from "../components/chat/ChatWindow.jsx";
import ThemeToggle from "../components/shared/ThemeToggle.jsx";

const STATES = { idle: "idle", matching: "matching", matched: "matched", partner_left: "partner_left" };

export default function ChatPage() {
  const { token, user, logout } = useAuth();
  const myUserId = user?.id || user?._id;

  const socketRef = useRef(null);
  const activeConversationIdRef = useRef(null);

  const [state, setState] = useState(STATES.idle);
  const [conversationId, setConversationId] = useState(null);
  const [roomSecret, setRoomSecret] = useState(null);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");
  const [loadingMessages, setLoadingMessages] = useState(false);

  useEffect(() => {
    activeConversationIdRef.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    if (!token) return;
    const s = createSocket(token);
    socketRef.current = s;

    s.on("connect_error", (err) => {
      setError(err?.message || "Socket connection error");
    });

    s.on("anonymous:matched", (payload) => {
      setError("");
      setConversationId(payload.conversationId);
      setRoomSecret(payload.roomSecret || null);
      setMessages([]);
      setState(STATES.matched);
      setLoadingMessages(false);
      s.emit("conversation:join", { conversationId: payload.conversationId }, (ack) => {
        if (ack && !ack.ok) setError(ack.message || "Failed to join room");
      });
    });

    s.on("anonymous:partner_left", () => {
      setConversationId(null);
      setRoomSecret(null);
      setMessages([]);
      setState(STATES.partner_left);
    });

    s.on("message:new", (msg) => {
      if (String(msg.conversationId) !== String(activeConversationIdRef.current)) return;
      setMessages((prev) => {
        const id = msg._id?.toString?.() ?? msg._id;
        if (prev.some((m) => (m._id?.toString?.() ?? m._id) === id)) return prev;
        return prev.concat(msg);
      });
    });

    return () => {
      s.disconnect();
      socketRef.current = null;
    };
  }, [token]);

  function startAnonymous() {
    setError("");
    setState(STATES.matching);
    socketRef.current?.emit("anonymous:join");
  }

  function skip() {
    setError("");
    setState(STATES.matching);
    setConversationId(null);
    setRoomSecret(null);
    setMessages([]);
    socketRef.current?.emit("anonymous:skip", () => {
      // Server already put us back in pool and will try to match again
    });
  }

  function stop() {
    setError("");
    setConversationId(null);
    setRoomSecret(null);
    setMessages([]);
    setState(STATES.idle);
    socketRef.current?.emit("anonymous:stop");
  }

  function sendMessage(text) {
    if (!conversationId) return;
    setError("");
    socketRef.current?.emit("message:send", { conversationId, text }, (ack) => {
      if (ack && !ack.ok) setError(ack.message || "Failed to send message");
    });
  }

  return (
    <div className="h-full flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors">
      <header className="h-14 flex items-center justify-between px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 shadow-sm dark:shadow-none transition-colors">
        <div className="font-semibold text-slate-900 dark:text-slate-100 text-lg tracking-tight">Oura Chat</div>
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-sm text-slate-500 dark:text-slate-400 truncate max-w-[120px] sm:max-w-[180px]">
            {user?.name || user?.email}
          </span>
          <ThemeToggle />
          <button
            onClick={logout}
            className="text-sm rounded-xl px-3 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors font-medium"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 flex flex-col">
        {state === STATES.idle && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <p className="text-slate-600 dark:text-slate-400 mb-6 max-w-sm">
              Chat with a random stranger. Every conversation uses an encrypted room — private and temporary.
            </p>
            <button
              onClick={startAnonymous}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-400 px-8 py-3.5 font-semibold text-white shadow-lg shadow-indigo-500/25 dark:shadow-indigo-500/20 transition-all hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-950"
            >
              Start anonymous chat
            </button>
          </div>
        )}

        {state === STATES.matching && (
          <div className="flex-1 flex flex-col items-center justify-center p-8">
            <div className="text-slate-600 dark:text-slate-400 mb-4 font-medium">Looking for someone online...</div>
            <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {state === STATES.partner_left && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <p className="text-slate-600 dark:text-slate-400 mb-6">Partner left the chat.</p>
            <button
              onClick={() => { setState(STATES.matching); socketRef.current?.emit("anonymous:join"); }}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-400 px-8 py-3.5 font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-950"
            >
              Find another
            </button>
          </div>
        )}

        {state === STATES.matched && (
          <div className="flex-1 min-h-0 flex flex-col">
            <ChatWindow
              title="Anonymous"
              messages={messages}
              myUserId={myUserId}
              disabled={false}
              error={error}
              loading={loadingMessages}
              onSend={sendMessage}
              encrypted={Boolean(roomSecret)}
              onSkip={skip}
              onStop={stop}
            />
          </div>
        )}
      </div>
    </div>
  );
}
