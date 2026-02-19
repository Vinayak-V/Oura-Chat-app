import { useState } from "react";

export default function MessageInput({ disabled, onSend }) {
  const [text, setText] = useState("");

  async function submit(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    await onSend(trimmed);
    setText("");
  }

  return (
    <form onSubmit={submit} className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 transition-colors">
      <div className="flex gap-2 max-w-4xl mx-auto">
        <input
          disabled={disabled}
          className="flex-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-60 transition-shadow"
          placeholder={disabled ? "Select a user to start chatting" : "Type a message..."}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          disabled={disabled}
          type="submit"
          className="rounded-xl bg-indigo-600 hover:bg-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-400 disabled:opacity-60 px-5 py-2.5 font-semibold text-white shadow-md hover:shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-950"
        >
          Send
        </button>
      </div>
    </form>
  );
}


