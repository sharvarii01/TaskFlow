import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  ListTodo,
  Loader,
  Plus,
  Sparkles,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import StatCard from '../components/dashboard/StatCard';
import TaskStatsChart from '../components/dashboard/TaskStatsChart';
import TaskList from '../components/tasks/TaskList';
import TaskModal from '../components/tasks/TaskModal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';
import { getGreeting } from '../utils/dateUtils';

export default function DashboardPage() {
  const { user } = useAuth();
  const {
    tasks,
    stats,
    loading,
    error,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
  } = useTasks();
  const navigate = useNavigate();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchTasks({ sortBy: 'createdAt', order: 'desc' });
  }, [fetchTasks]);

  const firstName = user?.name?.split(' ')[0] || 'there';
  const recentTasks = tasks.slice(0, 5);

  const handleModalSubmit = async (payload) => {
    if (editingTask) {
      await updateTask(editingTask._id, payload);
    } else {
      await createTask(payload);
    }
    setModalOpen(false);
    setEditingTask(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    setDeleting(true);
    try {
      await deleteTask(deletingTask._id);
      setDeletingTask(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell
      title="Dashboard"
      subtitle="Track your progress and stay ahead of your schedule"
    >
      <div className="space-y-6">
        {/* Welcome banner */}
        <section className="relative overflow-hidden rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50 via-white to-blue-50 p-6 shadow-soft sm:p-7">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-brand-200/30 blur-2xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                TaskFlow Workspace
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {getGreeting()}, {firstName}!
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                {stats.dueToday > 0
                  ? `You have ${stats.dueToday} ${stats.dueToday === 1 ? 'task' : 'tasks'} due today${stats.overdue > 0 ? ` and ${stats.overdue} overdue` : ''}.`
                  : stats.pending > 0
                  ? `You have ${stats.pending} active ${stats.pending === 1 ? 'task' : 'tasks'} in progress or queued.`
                  : stats.total > 0
                  ? 'Everything is completed. Great job staying on top of your time!'
                  : 'Ready to organize your day? Create your first task to begin.'}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <Button
                variant="secondary"
                onClick={() => navigate('/assistant')}
              >
                <Sparkles className="h-4 w-4 text-brand-500" />
                Ask AI
              </Button>
              <Button
                variant="secondary"
                onClick={() => navigate('/tasks')}
              >
                View All Tasks
              </Button>
              <Button
                onClick={() => {
                  setEditingTask(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Task
              </Button>
            </div>
          </div>
        </section>

        {/* Summary KPI cards */}
        <section
          aria-label="Task summary statistics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
        >
          <StatCard
            label="Total Tasks"
            value={stats.total}
            hint={`${stats.completionRate}% overall completion`}
            icon={Layers}
            tone="brand"
            onClick={() => navigate('/tasks')}
          />
          <StatCard
            label="Completed"
            value={stats.completed}
            hint="Finished tasks"
            icon={CheckCircle2}
            tone="emerald"
            onClick={() => navigate('/tasks/completed')}
          />
          <StatCard
            label="Pending"
            value={stats.pending}
            hint={`${stats.todo} to do · ${stats.inProgress} active`}
            icon={Clock}
            tone="amber"
            onClick={() => navigate('/tasks')}
          />
          <StatCard
            label="In Progress"
            value={stats.inProgress}
            hint="Currently working on"
            icon={Loader}
            tone="blue"
            onClick={() => navigate('/tasks?status=In%20Progress')}
          />
          <StatCard
            label="Overdue"
            value={stats.overdue}
            hint={stats.overdue > 0 ? 'Needs attention' : 'All caught up'}
            icon={AlertTriangle}
            tone="rose"
            onClick={() => navigate('/tasks?view=overdue')}
          />
        </section>

        {/* Visual statistics charts */}
        <section aria-label="Task analytics charts">
          <TaskStatsChart stats={stats} />
        </section>

        {/* Recent Tasks */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <ListTodo className="h-5 w-5 text-brand-500" />
                Recent Tasks
              </h2>
              <p className="text-xs text-slate-500">
                Your latest added tasks with quick actions
              </p>
            </div>
            <Link
              to="/tasks"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 transition-colors hover:text-brand-700"
            >
              See all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <TaskList
            tasks={recentTasks}
            loading={loading}
            error={error}
            emptyTitle="Your workspace is clear"
            emptyDescription="Create a task to track deadlines, assign priority, and monitor your progress."
            onRetry={() => fetchTasks({ sortBy: 'createdAt', order: 'desc' })}
            onCreateClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
            onToggleComplete={toggleTaskComplete}
            onStatusChange={(task, status) => updateTask(task._id, { status })}
            onEdit={(task) => {
              setEditingTask(task);
              setModalOpen(true);
            }}
            onDelete={(task) => setDeletingTask(task)}
          />
        </section>
      </div>

      <TaskModal
        open={modalOpen}
        initialTask={editingTask}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleModalSubmit}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        title="Delete task"
        description={
          deletingTask
            ? `Are you sure you want to permanently delete "${deletingTask.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete task"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeletingTask(null)}
      />
    </AppShell>
  );
}
