import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import TaskFilters from '../components/tasks/TaskFilters';
import TaskList from '../components/tasks/TaskList';
import TaskModal from '../components/tasks/TaskModal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Button from '../components/common/Button';
import { useTasks } from '../context/TaskContext';

const VIEW_META = {
  all: {
    title: 'All Tasks',
    subtitle: 'View, filter, and organize everything in one place',
    emptyTitle: 'No tasks match your view',
    emptyDescription:
      'Create a new task or adjust your filters to find what you are looking for.',
  },
  today: {
    title: 'Today',
    subtitle: 'Tasks scheduled with a deadline for today',
    emptyTitle: 'Nothing due today',
    emptyDescription:
      'You have no tasks with today as a deadline. Enjoy the focus time or plan ahead.',
  },
  upcoming: {
    title: 'Upcoming',
    subtitle: 'Incomplete tasks scheduled after today',
    emptyTitle: 'No upcoming tasks',
    emptyDescription:
      'Add due dates to your tasks to keep your upcoming schedule clearly organized.',
  },
  completed: {
    title: 'Completed',
    subtitle: 'A record of everything you have finished',
    emptyTitle: 'No completed tasks yet',
    emptyDescription:
      'Mark tasks as completed as you finish them to build momentum.',
  },
  overdue: {
    title: 'Overdue Tasks',
    subtitle: 'Past-deadline tasks that need your attention',
    emptyTitle: 'No overdue tasks',
    emptyDescription: 'You are completely caught up on all your deadlines!',
  },
};

export default function TasksPage({ view = 'all' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const effectiveView = view === 'all' && searchParams.get('view') === 'overdue' ? 'overdue' : view;
  const meta = VIEW_META[effectiveView] || VIEW_META.all;

  const {
    tasks,
    loading,
    error,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
  } = useTasks();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState(() => searchParams.get('status') || '');
  const [priority, setPriority] = useState(() => searchParams.get('priority') || '');
  const [sort, setSort] = useState(
    view === 'upcoming' || view === 'today' ? 'dueDate:asc' : 'createdAt:desc'
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Sync view changes
  useEffect(() => {
    setStatus(view === 'all' ? searchParams.get('status') || '' : '');
    setPriority(searchParams.get('priority') || '');
    setSort(view === 'upcoming' || view === 'today' ? 'dueDate:asc' : 'createdAt:desc');
  }, [view, searchParams]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch filtered tasks from MongoDB
  useEffect(() => {
    const [sortBy, order] = sort.split(':');
    fetchTasks({
      view: effectiveView === 'all' ? undefined : effectiveView,
      search: debouncedSearch || undefined,
      status: effectiveView === 'completed' ? 'Completed' : status || undefined,
      priority: priority || undefined,
      sortBy,
      order,
    });
  }, [effectiveView, debouncedSearch, status, priority, sort, fetchTasks]);

  const handleReset = () => {
    setSearch('');
    setDebouncedSearch('');
    setStatus('');
    setPriority('');
    setSort('createdAt:desc');
    if (searchParams.toString()) {
      setSearchParams({});
    }
  };

  const handleRetry = () => {
    const [sortBy, order] = sort.split(':');
    fetchTasks({
      view: effectiveView === 'all' ? undefined : effectiveView,
      search: debouncedSearch || undefined,
      status: effectiveView === 'completed' ? 'Completed' : status || undefined,
      priority: priority || undefined,
      sortBy,
      order,
    });
  };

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
    <AppShell title={meta.title} subtitle={meta.subtitle}>
      <div className="space-y-5">
        {/* Toolbar row */}
        <TaskFilters
          search={search}
          status={status}
          priority={priority}
          sort={sort}
          onSearchChange={setSearch}
          onStatusChange={setStatus}
          onPriorityChange={setPriority}
          onSortChange={setSort}
          onReset={handleReset}
          hideStatusFilter={view === 'completed'}
        />

        {/* Result header */}
        <div className="flex items-center justify-between px-1">
          <p className="text-sm text-slate-500">
            Showing{' '}
            <span className="font-semibold text-slate-900">{tasks.length}</span>{' '}
            {tasks.length === 1 ? 'task' : 'tasks'}
            {debouncedSearch && (
              <>
                {' '}
                for <span className="font-medium text-brand-600">&ldquo;{debouncedSearch}&rdquo;</span>
              </>
            )}
          </p>

          <Button
            variant="ghost"
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
            className="text-brand-600 hover:bg-brand-50 hover:text-brand-700"
          >
            <Plus className="h-4 w-4" />
            Add task
          </Button>
        </div>

        {/* Task List */}
        <TaskList
          tasks={tasks}
          loading={loading}
          error={error}
          emptyTitle={meta.emptyTitle}
          emptyDescription={meta.emptyDescription}
          onRetry={handleRetry}
          onCreateClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
          onToggleComplete={toggleTaskComplete}
          onStatusChange={(task, nextStatus) => updateTask(task._id, { status: nextStatus })}
          onEdit={(task) => {
            setEditingTask(task);
            setModalOpen(true);
          }}
          onDelete={(task) => setDeletingTask(task)}
        />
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
