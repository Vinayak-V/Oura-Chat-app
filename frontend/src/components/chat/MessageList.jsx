import { useEffect, useRef } from "react";

/**
 * MessageList component displays all messages in a conversation.
 * Auto-scrolls to bottom when new messages arrive.
 */
export default function MessageList({ messages, myUserId }) {
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-slate-50/50 dark:bg-slate-900/30 transition-colors">
      {messages.map((m) => {
        const mine = String(m.senderId) === String(myUserId);
        return (
          <div
            key={m._id ?? m.createdAt + m.text}
            className={mine ? "flex justify-end" : "flex justify-start"}
          >
            <div
              className={[
                "max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm",
                mine
                  ? "bg-indigo-600 dark:bg-indigo-500 text-white rounded-br-md"
                  : "bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-600 rounded-bl-md"
              ].join(" ")}
            >
              {m.text}
              <div className={`mt-1 text-[10px] ${mine ? "text-indigo-200 dark:text-indigo-100/80" : "text-slate-500 dark:text-slate-400"}`}>
                {m.createdAt ? new Date(m.createdAt).toLocaleTimeString() : ""}
              </div>
            </div>
          </div>
        );
      })}

      {!messages.length ? (
        <div className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">No messages yet. Say hi!</div>
      ) : null}

      <div ref={messagesEndRef} />
    </div>
  );
}


