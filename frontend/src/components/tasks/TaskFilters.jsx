import { ArrowUpDown, RotateCcw, Search, X } from 'lucide-react';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../utils/taskConstants';

export default function TaskFilters({
  search,
  status,
  priority,
  sort,
  onSearchChange,
  onStatusChange,
  onPriorityChange,
  onSortChange,
  onReset,
  hideStatusFilter = false,
}) {
  const hasActiveFilters = Boolean(search || (!hideStatusFilter && status) || priority || sort !== 'createdAt:desc');

  return (
    <div className="tf-card p-3.5 sm:p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        {/* Search */}
        <div className={`relative ${hideStatusFilter ? 'lg:col-span-6' : 'lg:col-span-4'}`}>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search tasks by title..."
            aria-label="Search tasks"
            className="tf-input pl-10 pr-9"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Status filter */}
        {!hideStatusFilter && (
          <div className="lg:col-span-2">
            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => onStatusChange(e.target.value)}
              className="tf-input"
            >
              <option value="">All Statuses</option>
              {TASK_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Priority filter */}
        <div className="lg:col-span-2">
          <select
            aria-label="Filter by priority"
            value={priority}
            onChange={(e) => onPriorityChange(e.target.value)}
            className="tf-input"
          >
            <option value="">All Priorities</option>
            {TASK_PRIORITIES.map((item) => (
              <option key={item} value={item}>
                {item} Priority
              </option>
            ))}
          </select>
        </div>

        {/* Sort */}
        <div className="relative lg:col-span-3">
          <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <select
            aria-label="Sort tasks"
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            className="tf-input pl-9"
          >
            <option value="createdAt:desc">Newest Created</option>
            <option value="createdAt:asc">Oldest Created</option>
            <option value="dueDate:asc">Due Date (Soonest)</option>
            <option value="dueDate:desc">Due Date (Latest)</option>
            <option value="priority:desc">Priority (High to Low)</option>
            <option value="priority:asc">Priority (Low to High)</option>
          </select>
        </div>

        {/* Reset */}
        <div className="flex items-center lg:col-span-1 lg:justify-end">
          <button
            type="button"
            onClick={onReset}
            disabled={!hasActiveFilters}
            title="Reset filters"
            className="inline-flex h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="lg:hidden">Reset filters</span>
          </button>
        </div>
      </div>
    </div>
  );
}
