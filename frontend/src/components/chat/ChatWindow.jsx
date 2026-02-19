import MessageInput from "./MessageInput.jsx";
import MessageList from "./MessageList.jsx";

export default function ChatWindow({
  title,
  messages,
  myUserId,
  disabled,
  error,
  loading,
  onSend,
  encrypted,
  onSkip,
  onStop
}) {
  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-950 transition-colors">
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <div className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
            {encrypted && (
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium" title="Encrypted room">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Encrypted room
              </span>
            )}
            {!encrypted && "Chat"}
          </div>
          <div className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{title || "Select a user"}</div>
        </div>
        {(onSkip != null || onStop != null) && (
          <div className="flex gap-2">
            {onSkip != null && (
              <button
                type="button"
                onClick={onSkip}
                className="text-sm rounded-xl px-4 py-2 border border-amber-400 dark:border-amber-600 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors font-medium"
              >
                Skip
              </button>
            )}
            {onStop != null && (
              <button
                type="button"
                onClick={onStop}
                className="text-sm rounded-xl px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors font-medium"
              >
                Stop
              </button>
            )}
          </div>
        )}
      </div>

      {error ? (
        <div className="mx-4 mt-4 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 rounded-xl p-3">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-sm text-slate-500 dark:text-slate-400">Loading messages...</div>
        </div>
      ) : (
        <MessageList messages={messages} myUserId={myUserId} />
      )}
      <MessageInput disabled={disabled || loading} onSend={onSend} />
    </div>
  );
}


