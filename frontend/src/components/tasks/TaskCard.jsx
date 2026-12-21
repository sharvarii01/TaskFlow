import { AlertCircle, Calendar, Check, Pencil, Trash2 } from 'lucide-react';
import { formatDueDate, isTaskDueToday, isTaskOverdue } from '../../utils/dateUtils';
import { PRIORITY_STYLES, TASK_STATUSES } from '../../utils/taskConstants';
import { CategoryBadge, PriorityBadge, StatusBadge } from '../common/Badge';

export default function TaskCard({
  task,
  onToggleComplete,
  onStatusChange,
  onEdit,
  onDelete,
}) {
  const completed = task.status === 'Completed';
  const overdue = isTaskOverdue(task);
  const dueToday = !completed && isTaskDueToday(task);
  const priorityStyle = PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium;

  return (
    <article
      className={`group tf-card border-l-4 ${priorityStyle.border} p-4 transition-all duration-150 hover:border-brand-200 hover:shadow-soft sm:p-5 ${
        completed ? 'bg-slate-50/70' : 'bg-white'
      }`}
    >
      <div className="flex items-start gap-3.5">
        {/* Complete toggle */}
        <button
          type="button"
          onClick={() => onToggleComplete(task)}
          title={completed ? 'Mark as To Do' : 'Mark as Completed'}
          aria-label={completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-150 ${
            completed
              ? 'border-emerald-500 bg-emerald-500 text-white'
              : 'border-slate-300 bg-white text-transparent hover:border-brand-500 hover:text-brand-300'
          }`}
        >
          <Check className="h-3 w-3 stroke-[3]" />
        </button>

        {/* Task body */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <h3
                className={`text-sm font-semibold leading-snug sm:text-[15px] ${
                  completed ? 'text-slate-400 line-through' : 'text-slate-900'
                }`}
              >
                {task.title}
              </h3>
              {task.description && (
                <p
                  className={`mt-1 line-clamp-2 text-xs leading-relaxed sm:text-sm ${
                    completed ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {task.description}
                </p>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex shrink-0 items-center gap-1 self-start">
              <button
                type="button"
                onClick={() => onEdit(task)}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-600"
                aria-label={`Edit ${task.title}`}
                title="Edit task"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(task)}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                aria-label={`Delete ${task.title}`}
                title="Delete task"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Metadata row */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={task.status} />
              <PriorityBadge priority={task.priority} />
              <CategoryBadge category={task.category} />

              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                  overdue
                    ? 'bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200/70'
                    : dueToday
                    ? 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200/70'
                    : 'text-slate-500'
                }`}
              >
                {overdue ? (
                  <AlertCircle className="h-3.5 w-3.5" />
                ) : (
                  <Calendar className="h-3.5 w-3.5" />
                )}
                {overdue ? `Overdue · ${formatDueDate(task.dueDate)}` : formatDueDate(task.dueDate)}
              </span>
            </div>

            {/* Quick status switcher */}
            <select
              aria-label={`Change status for ${task.title}`}
              value={task.status}
              onChange={(e) => onStatusChange(task, e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-brand-300 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/15"
            >
              {TASK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </article>
  );
}
