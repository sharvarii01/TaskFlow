export const TASK_STATUSES = ['To Do', 'In Progress', 'Completed'];

export const TASK_PRIORITIES = ['Low', 'Medium', 'High'];

export const SUGGESTED_CATEGORIES = [
  'Work',
  'Personal',
  'Study',
  'Health',
  'Finance',
  'Project',
  'General',
];

export const STATUS_STYLES = {
  'To Do': {
    badge: 'bg-slate-100 text-slate-700 ring-slate-200/80',
    dot: 'bg-slate-400',
    chart: '#94A3B8',
  },
  'In Progress': {
    badge: 'bg-blue-50 text-blue-700 ring-blue-200/80',
    dot: 'bg-blue-500',
    chart: '#3B82F6',
  },
  Completed: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
    dot: 'bg-emerald-500',
    chart: '#10B981',
  },
};

export const PRIORITY_STYLES = {
  Low: {
    badge: 'bg-slate-100 text-slate-600 ring-slate-200/80',
    dot: 'bg-slate-400',
    border: 'border-l-slate-300',
    chart: '#858DF9',
  },
  Medium: {
    badge: 'bg-amber-50 text-amber-700 ring-amber-200/80',
    dot: 'bg-amber-500',
    border: 'border-l-amber-400',
    chart: '#F59E0B',
  },
  High: {
    badge: 'bg-rose-50 text-rose-700 ring-rose-200/80',
    dot: 'bg-rose-500',
    border: 'border-l-rose-500',
    chart: '#F43F5E',
  },
};

export const INITIAL_STATS = {
  total: 0,
  completed: 0,
  todo: 0,
  inProgress: 0,
  pending: 0,
  overdue: 0,
  dueToday: 0,
  upcoming: 0,
  completionRate: 0,
  byPriority: {
    Low: 0,
    Medium: 0,
    High: 0,
  },
  byCategory: {},
};
