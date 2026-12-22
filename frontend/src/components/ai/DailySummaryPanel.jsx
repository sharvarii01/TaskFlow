import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import { PriorityBadge } from '../common/Badge';
import Button from '../common/Button';

export default function DailySummaryPanel({ data, loading, error, onRefresh, onAskAi }) {
  if (loading) {
    return (
      <div className="tf-card flex flex-col items-center justify-center gap-3 py-16">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
        <p className="text-sm font-medium text-slate-700">Analyzing your real tasks with Gemini...</p>
        <p className="text-xs text-slate-400">Checking deadlines, priorities, and completion history</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="tf-card flex flex-col items-center justify-center gap-3 p-10 text-center">
        <AlertTriangle className="h-7 w-7 text-rose-500" />
        <h3 className="text-base font-semibold text-slate-900">Unable to generate daily summary</h3>
        <p className="max-w-md text-sm text-slate-500">{error}</p>
        <Button variant="secondary" onClick={onRefresh} className="mt-2">
          <RefreshCw className="h-4 w-4" />
          Try again
        </Button>
      </div>
    );
  }

  if (!data?.snapshot) return null;

  const { snapshot, aiSummary, configured } = data;
  const m = snapshot.metrics;

  return (
    <div className="space-y-5">
      {/* Header banner */}
      <div className="relative overflow-hidden rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50 via-white to-blue-50 p-6 shadow-soft">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
              <Sparkles className="h-3 w-3" />
              AI Daily Productivity Summary · {snapshot.today}
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900">
              {aiSummary?.headline || 'Your Daily Snapshot'}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
              {aiSummary?.overview ||
                `You have completed ${m.completedToday} task(s) today, with ${m.pending} pending, ${m.overdue} overdue, and ${m.upcoming7Days} upcoming in the next 7 days.`}
            </p>
            {!configured && (
              <p className="mt-2 text-xs font-medium text-amber-700">
                Add <code className="rounded bg-amber-100 px-1 py-0.5">GEMINI_API_KEY</code> in your server environment variables to enable AI-written insights and tomorrow&apos;s recommendations.
              </p>
            )}
          </div>
          <Button variant="secondary" onClick={onRefresh} className="shrink-0">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Live metric strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="tf-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
            Completed Today
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900">{m.completedToday}</p>
          <p className="text-[11px] text-slate-400">{m.completedLast7Days} in last 7 days</p>
        </div>
        <div className="tf-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-600">
            <Clock className="h-4 w-4" />
            Still Pending
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900">{m.pending}</p>
          <p className="text-[11px] text-slate-400">{m.inProgress} in progress</p>
        </div>
        <div className="tf-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600">
            <CalendarClock className="h-4 w-4" />
            Upcoming (7d)
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900">{m.upcoming7Days}</p>
          <p className="text-[11px] text-slate-400">{m.dueToday} due today</p>
        </div>
        <div className="tf-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-600">
            <AlertTriangle className="h-4 w-4" />
            Overdue
          </div>
          <p className={`mt-2 font-display text-2xl font-bold ${m.overdue > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
            {m.overdue}
          </p>
          <p className="text-[11px] text-slate-400">{m.completionRate}% overall rate</p>
        </div>
      </div>

      {/* Tomorrow's Priorities + AI Suggestions */}
      {aiSummary && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="tf-card p-5">
            <div className="mb-3.5 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Target className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Recommended Priorities for Tomorrow</h3>
            </div>
            {aiSummary.tomorrowPriorities?.length ? (
              <ul className="space-y-2.5">
                {aiSummary.tomorrowPriorities.map((item, i) => (
                  <li
                    key={`${item.title}-${i}`}
                    className="rounded-xl border border-slate-100 bg-surface-canvas p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-800">{item.title}</p>
                      <PriorityBadge priority={item.priority || 'Medium'} />
                    </div>
                    {item.reason && (
                      <p className="mt-1 text-xs text-slate-500">{item.reason}</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">All clear — plan tomorrow&apos;s goals in chat.</p>
            )}
          </div>

          <div className="tf-card flex flex-col justify-between p-5">
            <div>
              <div className="mb-3.5 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Lightbulb className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Personalized Suggestions</h3>
              </div>
              {aiSummary.suggestions?.length ? (
                <ul className="space-y-2.5">
                  {aiSummary.suggestions.map((tip, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-surface-canvas p-3 text-sm text-slate-700"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-bold text-brand-700">
                        {i + 1}
                      </span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">Add more tasks for deeper personalized coaching.</p>
              )}
            </div>

            {aiSummary.focusTip && (
              <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50/70 px-3.5 py-2.5 text-xs font-medium text-brand-800">
                <strong className="font-semibold">Focus tip:</strong> {aiSummary.focusTip}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Real task lists */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="tf-card p-5">
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            Overdue Tasks ({snapshot.overdueList.length})
          </h3>
          {snapshot.overdueList.length === 0 ? (
            <p className="text-sm text-slate-500">No overdue tasks — you&apos;re right on schedule!</p>
          ) : (
            <ul className="space-y-2">
              {snapshot.overdueList.slice(0, 6).map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-rose-50/70 px-3 py-2 text-xs"
                >
                  <span className="truncate font-semibold text-slate-800">{t.title}</span>
                  <span className="shrink-0 font-medium text-rose-600">Due {t.dueDate}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="tf-card p-5">
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            Upcoming Deadlines ({snapshot.upcomingList.length})
          </h3>
          {snapshot.upcomingList.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming deadlines scheduled for the next 7 days.</p>
          ) : (
            <ul className="space-y-2">
              {snapshot.upcomingList.slice(0, 6).map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-surface-canvas px-3 py-2 text-xs"
                >
                  <span className="truncate font-semibold text-slate-800">{t.title}</span>
                  <span className="shrink-0 text-slate-500">{t.dueDate}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {onAskAi && (
        <div className="flex justify-end">
          <Button onClick={() => onAskAi('Based on my daily summary, build a time-blocked plan for tomorrow.')}>
            <Sparkles className="h-4 w-4" />
            Plan Tomorrow in Chat
          </Button>
        </div>
      )}
    </div>
  );
}
