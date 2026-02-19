export default function Sidebar({ users, activeUserId, onSelectUser, loading }) {
  return (
    <div className="h-full w-80 border-r border-slate-800 bg-slate-950">
      <div className="p-4 border-b border-slate-800">
        <div className="text-sm font-semibold text-slate-200">Users</div>
        <div className="text-xs text-slate-500 mt-1">Start a 1:1 chat</div>
      </div>

      <div className="p-2 space-y-1 overflow-y-auto">
        {loading ? (
          <div className="text-sm text-slate-500 p-3">Loading users...</div>
        ) : (
          <>
            {users.map((u) => {
              const active = String(u._id) === String(activeUserId);
              return (
                <button
                  key={u._id}
                  onClick={() => onSelectUser(u)}
                  className={[
                    "w-full text-left rounded-xl px-3 py-2 border",
                    active
                      ? "bg-slate-900 border-slate-700"
                      : "bg-transparent border-transparent hover:bg-slate-900/50 hover:border-slate-800"
                  ].join(" ")}
                >
                  <div className="text-sm font-medium">{u.name}</div>
                  <div className="text-xs text-slate-500">{u.email}</div>
                </button>
              );
            })}

            {!users.length ? (
              <div className="text-sm text-slate-500 p-3">No other users yet.</div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}


