import { useEffect, useState } from 'react';
import { Calendar, Flag, Layers, Tag, X } from 'lucide-react';
import {
  SUGGESTED_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../../utils/taskConstants';
import { toDateInputValue } from '../../utils/dateUtils';
import Button from '../common/Button';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'General',
  priority: 'Medium',
  status: 'To Do',
  dueDate: '',
};

export default function TaskModal({ open, onClose, onSubmit, initialTask = null }) {
  const isEditing = Boolean(initialTask);

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      setForm({
        title: initialTask.title || '',
        description: initialTask.description || '',
        category: initialTask.category || 'General',
        priority: initialTask.priority || 'Medium',
        status: initialTask.status || 'To Do',
        dueDate: toDateInputValue(initialTask.dueDate),
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
  }, [open, initialTask]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim()) {
      nextErrors.title = 'Task title is required.';
    } else if (form.title.trim().length > 120) {
      nextErrors.title = 'Title cannot exceed 120 characters.';
    }
    if (form.description.length > 2000) {
      nextErrors.description = 'Description cannot exceed 2000 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category.trim() || 'General',
        priority: form.priority,
        status: form.status,
        dueDate: form.dueDate || null,
      });
    } catch {
      // Error notification is handled by TaskContext
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        onClick={() => !submitting && onClose()}
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-elevated">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="task-modal-title" className="text-lg font-bold text-slate-900">
              {isEditing ? 'Edit Task' : 'Create New Task'}
            </h2>
            <p className="text-xs text-slate-500">
              {isEditing
                ? 'Update task details, priority, deadline, or progress.'
                : 'Add a task to keep your workflow organized.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6" noValidate>
          {/* Title */}
          <div>
            <label htmlFor="task-title" className="tf-label">
              Task title <span className="text-rose-500">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              value={form.title}
              onChange={handleChange('title')}
              placeholder="e.g. Finalize quarterly report"
              className={`tf-input ${errors.title ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10' : ''}`}
              autoFocus
            />
            {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
          </div>

          {/* Description */}
          <div>
            <label htmlFor="task-description" className="tf-label">
              Description
            </label>
            <textarea
              id="task-description"
              rows={3}
              value={form.description}
              onChange={handleChange('description')}
              placeholder="Add notes, links, or key deliverables..."
              className="tf-input resize-none"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description}</p>
            )}
          </div>

          {/* Category & Due Date */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="task-category" className="tf-label flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-slate-400" />
                Category
              </label>
              <input
                id="task-category"
                type="text"
                list="category-suggestions"
                value={form.category}
                onChange={handleChange('category')}
                placeholder="Work, Personal..."
                className="tf-input"
              />
              <datalist id="category-suggestions">
                {SUGGESTED_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="task-due-date" className="tf-label flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Due date
              </label>
              <input
                id="task-due-date"
                type="date"
                value={form.dueDate}
                onChange={handleChange('dueDate')}
                className="tf-input"
              />
            </div>
          </div>

          {/* Priority & Status */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="task-priority" className="tf-label flex items-center gap-1.5">
                <Flag className="h-3.5 w-3.5 text-slate-400" />
                Priority
              </label>
              <select
                id="task-priority"
                value={form.priority}
                onChange={handleChange('priority')}
                className="tf-input"
              >
                {TASK_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-status" className="tf-label flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-slate-400" />
                Status
              </label>
              <select
                id="task-status"
                value={form.status}
                onChange={handleChange('status')}
                className="tf-input"
              >
                {TASK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {isEditing ? 'Save Changes' : 'Create Task'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
