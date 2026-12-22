import { MessageSquare, Plus, Trash2, X } from 'lucide-react';

export default function ConversationSidebar({
  conversations,
  activeId,
  loading,
  open,
  onClose,
  onSelect,
  onNewChat,
  onDelete,
}) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[1px] xl:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <div
        className={`fixed inset-y-0 right-0 z-50 flex w-72 flex-col border-l border-surface-border bg-white shadow-elevated transition-transform duration-200 xl:static xl:z-auto xl:w-64 xl:translate-x-0 xl:rounded-2xl xl:border xl:shadow-card ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-3.5">
          <h3 className="text-sm font-semibold text-slate-900">Conversations</h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onNewChat}
              className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-100"
              title="Start new conversation"
            >
              <Plus className="h-3.5 w-3.5" />
              New
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 xl:hidden"
              aria-label="Close conversation history"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-2.5">
          {loading ? (
            <div className="space-y-2 p-2">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-12 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <MessageSquare className="mx-auto h-6 w-6 text-slate-300" />
              <p className="mt-2 text-xs font-medium text-slate-500">No conversations yet</p>
              <p className="mt-1 text-[11px] text-slate-400">
                Ask TaskFlow AI a question to start your history.
              </p>
            </div>
          ) : (
            conversations.map((conv) => {
              const isActive = conv._id === activeId;
              return (
                <div
                  key={conv._id}
                  className={`group flex items-start gap-2 rounded-xl px-2.5 py-2 transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-100'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(conv._id);
                      onClose();
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-xs font-semibold">{conv.title || 'New conversation'}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {conv.messageCount || 0} {conv.messageCount === 1 ? 'msg' : 'msgs'}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(conv)}
                    className="rounded-md p-1 text-slate-300 opacity-0 transition-all hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 focus:opacity-100"
                    aria-label={`Delete conversation ${conv.title}`}
                    title="Delete conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}
