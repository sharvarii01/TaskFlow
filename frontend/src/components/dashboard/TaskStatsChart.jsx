import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, PieChart as PieChartIcon } from 'lucide-react';
import { PRIORITY_STYLES, STATUS_STYLES } from '../../utils/taskConstants';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-elevated">
      <p className="font-semibold text-slate-800">{label || item.name}</p>
      <p className="mt-0.5 text-slate-500">
        {item.value} {item.value === 1 ? 'task' : 'tasks'}
      </p>
    </div>
  );
}

export default function TaskStatsChart({ stats }) {
  const statusData = [
    { name: 'To Do', value: stats.todo, color: STATUS_STYLES['To Do'].chart },
    { name: 'In Progress', value: stats.inProgress, color: STATUS_STYLES['In Progress'].chart },
    { name: 'Completed', value: stats.completed, color: STATUS_STYLES.Completed.chart },
  ];

  const pieData = statusData.filter((item) => item.value > 0);

  const priorityData = [
    { name: 'Low', count: stats.byPriority?.Low || 0, color: PRIORITY_STYLES.Low.chart },
    { name: 'Medium', count: stats.byPriority?.Medium || 0, color: PRIORITY_STYLES.Medium.chart },
    { name: 'High', count: stats.byPriority?.High || 0, color: PRIORITY_STYLES.High.chart },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Status Distribution Donut */}
      <div className="tf-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Task Status Overview</h2>
            <p className="text-xs text-slate-500">Distribution across workflow stages</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
            <PieChartIcon className="h-4 w-4" />
          </div>
        </div>

        {stats.total === 0 ? (
          <div className="flex h-56 flex-col items-center justify-center rounded-xl bg-surface-canvas text-center">
            <p className="text-sm font-medium text-slate-500">No task data yet</p>
            <p className="mt-1 text-xs text-slate-400">
              Create your first task to see status analytics.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative h-52 w-full max-w-[210px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={84}
                    paddingAngle={pieData.length > 1 ? 3 : 0}
                    strokeWidth={0}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-2xl font-bold text-slate-900">
                  {stats.completionRate}%
                </span>
                <span className="text-[11px] font-medium text-slate-400">Completed</span>
              </div>
            </div>

            <div className="w-full flex-1 space-y-3">
              {statusData.map((item) => {
                const percent =
                  stats.total > 0 ? Math.round((item.value / stats.total) * 100) : 0;
                return (
                  <div key={item.name}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium text-slate-700">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {item.value}{' '}
                        <span className="font-normal text-slate-400">({percent}%)</span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${percent}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Priority Breakdown Bar Chart */}
      <div className="tf-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Tasks by Priority</h2>
            <p className="text-xs text-slate-500">Focus distribution across urgency levels</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-500">
            <BarChart3 className="h-4 w-4" />
          </div>
        </div>

        {stats.total === 0 ? (
          <div className="flex h-56 flex-col items-center justify-center rounded-xl bg-surface-canvas text-center">
            <p className="text-sm font-medium text-slate-500">No priority data yet</p>
            <p className="mt-1 text-xs text-slate-400">
              Tasks you add will automatically be charted here.
            </p>
          </div>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={priorityData}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                barCategoryGap="28%"
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F6" vertical={false} />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12, fontWeight: 500 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F4F5FF' }} />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={56}>
                  {priorityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
