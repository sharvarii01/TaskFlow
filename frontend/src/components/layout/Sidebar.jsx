import { NavLink, useNavigate } from 'react-router-dom';
import {
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import Logo from '../common/Logo';
import { useAuth } from '../../context/AuthContext';
import { useTasks } from '../../context/TaskContext';

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const { stats } = useTasks();
  const navigate = useNavigate();

  const navItems = [
    {
      label: 'Dashboard',
      to: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'All Tasks',
      to: '/tasks',
      icon: ListTodo,
      count: stats.total,
      end: true,
    },
    {
      label: 'Today',
      to: '/tasks/today',
      icon: CalendarCheck2,
      count: stats.dueToday,
    },
    {
      label: 'Upcoming',
      to: '/tasks/upcoming',
      icon: CalendarClock,
      count: stats.upcoming,
    },
    {
      label: 'Completed',
      to: '/tasks/completed',
      icon: CheckCircle2,
      count: stats.completed,
    },
    {
      label: 'AI Assistant',
      to: '/assistant',
      icon: Sparkles,
      badge: 'AI',
    },
    {
      label: 'Settings',
      to: '/settings',
      icon: Settings,
    },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-surface-border bg-white transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? 'translate-x-0 shadow-elevated lg:shadow-none' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-surface-border/70 px-5">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Main navigation">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-[18px] w-[18px] transition-colors ${
                          isActive
                            ? 'text-brand-600'
                            : 'text-slate-400 group-hover:text-slate-600'
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.badge ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          isActive
                            ? 'bg-brand-500 text-white'
                            : 'bg-gradient-to-r from-brand-500 to-blue-500 text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : (
                      typeof item.count === 'number' &&
                      item.count > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            isActive
                              ? 'bg-brand-100 text-brand-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {item.count}
                        </span>
                      )
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Progress mini card */}
        <div className="mx-3 mb-3 rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-blue-50/70 p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">Completion Rate</span>
            <span className="font-bold text-brand-600">{stats.completionRate}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-blue-500 transition-all duration-300"
              style={{ width: `${stats.completionRate}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            {stats.completed} of {stats.total} tasks completed
          </p>
        </div>

        {/* User profile & logout */}
        <div className="border-t border-surface-border/80 p-3">
          <div className="mb-2 flex items-center gap-3 rounded-xl px-2 py-1.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-blue-500 text-xs font-bold text-white shadow-sm">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">{user?.name}</p>
              <p className="truncate text-xs text-slate-400">{user?.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-[18px] w-[18px]" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
