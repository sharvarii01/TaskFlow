import { AlertCircle, Plus, RefreshCw } from 'lucide-react';
import TaskCard from './TaskCard';
import EmptyState from '../common/EmptyState';
import LoadingSpinner from '../common/LoadingSpinner';
import Button from '../common/Button';

export default function TaskList({
  tasks,
  loading,
  error,
  emptyTitle,
  emptyDescription,
  onRetry,
  onCreateClick,
  onToggleComplete,
  onStatusChange,
  onEdit,
  onDelete,
}) {
  if (loading) {
    return <LoadingSpinner label="Loading your tasks..." />;
  }

  if (error) {
    return (
      <div className="tf-card flex flex-col items-center justify-center p-10 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-slate-900">Unable to load tasks</h3>
        <p className="mt-1 max-w-sm text-sm text-slate-500">{error}</p>
        {onRetry && (
          <Button variant="secondary" onClick={onRetry} className="mt-4">
            <RefreshCw className="h-4 w-4" />
            Try again
          </Button>
        )}
      </div>
    );
  }

  if (!tasks.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={
          onCreateClick && (
            <Button onClick={onCreateClick}>
              <Plus className="h-4 w-4" />
              Create task
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="space-y-3">
      {tasks.map((task) => (
        <TaskCard
          key={task._id}
          task={task}
          onToggleComplete={onToggleComplete}
          onStatusChange={onStatusChange}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
