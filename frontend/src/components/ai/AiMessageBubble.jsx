import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  CheckCircle2,
  ListPlus,
  Loader2,
  PencilLine,
  PlusCircle,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { PriorityBadge } from '../common/Badge';

const ACTION_META = {
  create_task: {
    label: 'Create Task',
    icon: PlusCircle,
    accent: 'border-brand-200 bg-brand-50/70',
    iconColor: 'text-brand-600',
  },
  update_task: {
    label: 'Update Task',
    icon: PencilLine,
    accent: 'border-blue-200 bg-blue-50/70',
    iconColor: 'text-blue-600',
  },
  delete_task: {
    label: 'Delete Task',
    icon: Trash2,
    accent: 'border-rose-200 bg-rose-50/70',
    iconColor: 'text-rose-600',
  },
  create_subtasks: {
    label: 'Create Subtasks',
    icon: ListPlus,
    accent: 'border-emerald-200 bg-emerald-50/70',
    iconColor: 'text-emerald-600',
  },
};

function ActionCard({
  action,
  busy,
  onConfirm,
  onCancel,
}) {
  const meta = ACTION_META[action.type] || ACTION_META.create_task;
  const Icon = meta.icon;
  const isPending = action.status === 'pending';
  const isConfirmed = action.status === 'confirmed';
  const isCancelled = action.status === 'cancelled';
  const p = action.payload || {};

  return (
    <div
      className={`mt-3 rounded-xl border p-3.5 transition-all ${
        isConfirmed
          ? 'border-emerald-200 bg-emerald-50/60'
          : isCancelled
          ? 'border-slate-200 bg-slate-50/80 opacity-80'
          : meta.accent
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${isConfirmed ? 'text-emerald-600' : isCancelled ? 'text-slate-400' : meta.iconColor}`} />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {meta.label}
            </p>
            <p className="mt-0.5 text-sm font-medium text-slate-800">{action.summary}</p>
          </div>
        </div>

        {isConfirmed && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Applied
          </span>
        )}
        {isCancelled && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
            <XCircle className="h-3.5 w-3.5" />
            Cancelled
          </span>
        )}
      </div>

      {/* Preview details */}
      {action.type === 'create_task' && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          {p.priority && <PriorityBadge priority={p.priority} />}
          {p.category && (
            <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-inset ring-slate-200">
              {p.category}
            </span>
          )}
          {p.dueDate && (
            <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-inset ring-slate-200">
              Due {p.dueDate}
            </span>
          )}
          {p.status && (
            <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-inset ring-slate-200">
              {p.status}
            </span>
          )}
        </div>
      )}

      {action.type === 'update_task' && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          {p.title && <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-slate-200">Title: {p.title}</span>}
          {p.priority && <PriorityBadge priority={p.priority} />}
          {p.status && <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-slate-200">Status → {p.status}</span>}
          {p.dueDate !== undefined && (
            <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-slate-200">
              Due → {p.dueDate || 'None'}
            </span>
          )}
          {p.category && <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-slate-200">{p.category}</span>}
        </div>
      )}

      {action.type === 'create_subtasks' && Array.isArray(p.subtasks) && (
        <ul className="mt-2.5 space-y-1.5 rounded-lg bg-white/80 p-2.5 text-xs text-slate-700 ring-1 ring-inset ring-slate-200/70">
          {p.subtasks.map((st, idx) => (
            <li key={`${st.title}-${idx}`} className="flex items-center justify-between gap-2">
              <span className="truncate">
                <span className="mr-1.5 font-semibold text-brand-500">{idx + 1}.</span>
                {st.title}
              </span>
              {st.dueDate && <span className="shrink-0 text-slate-400">{st.dueDate}</span>}
            </li>
          ))}
        </ul>
      )}

      {isPending && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-all disabled:opacity-60 ${
              action.type === 'delete_task'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-brand-500 hover:bg-brand-600'
            }`}
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
            {action.type === 'delete_task' ? 'Confirm Delete' : 'Confirm'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      )}

      {action.resultMessage && !isPending && (
        <p className="mt-2 text-xs text-slate-500">{action.resultMessage}</p>
      )}
    </div>
  );
}

export default function AiMessageBubble({
  message,
  userInitials,
  busyActionId,
  onConfirmAction,
  onCancelAction,
}) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      {isUser ? (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-[11px] font-bold text-white shadow-sm">
          {userInitials}
        </div>
      ) : (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-blue-500 text-white shadow-sm">
          <Sparkles className="h-4 w-4" />
        </div>
      )}

      {/* Bubble */}
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%] ${
          isUser
            ? 'rounded-tr-sm bg-brand-500 text-white shadow-sm'
            : 'rounded-tl-sm border border-surface-border bg-white text-slate-700 shadow-card'
        }`}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <>
            <div className="space-y-2 [&_a]:text-brand-600 [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-brand-300 [&_blockquote]:pl-3 [&_blockquote]:italic [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-xs [&_code]:text-brand-700 [&_h1]:text-base [&_h1]:font-bold [&_h1]:text-slate-900 [&_h2]:text-[15px] [&_h2]:font-bold [&_h2]:text-slate-900 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-slate-900 [&_li]:ml-4 [&_ol]:list-decimal [&_ol]:space-y-1 [&_p]:leading-relaxed [&_strong]:font-semibold [&_strong]:text-slate-900 [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs [&_td]:border [&_td]:border-slate-200 [&_td]:px-2.5 [&_td]:py-1.5 [&_th]:border [&_th]:border-slate-200 [&_th]:bg-surface-canvas [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-semibold [&_ul]:list-disc [&_ul]:space-y-1">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>

            {Array.isArray(message.proposedActions) && message.proposedActions.length > 0 && (
              <div className="mt-2 space-y-2">
                {message.proposedActions.map((action) => (
                  <ActionCard
                    key={action.id}
                    action={action}
                    busy={busyActionId === action.id}
                    onConfirm={() => onConfirmAction(message._id, action.id)}
                    onCancel={() => onCancelAction(message._id, action.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
