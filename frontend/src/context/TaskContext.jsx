import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getErrorMessage } from '../services/api';
import { taskService } from '../services/taskService';
import { INITIAL_STATS } from '../utils/taskConstants';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const TaskContext = createContext(null);

export function TaskProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { toastSuccess, toastError } = useToast();

  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const lastQueryRef = useRef({});

  // Reset state when user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      setTasks([]);
      setStats(INITIAL_STATS);
      setError(null);
      lastQueryRef.current = {};
    }
  }, [isAuthenticated]);

  const fetchStats = useCallback(async () => {
    if (!isAuthenticated) return null;
    try {
      const data = await taskService.getStats();
      setStats(data.stats);
      return data.stats;
    } catch {
      return null;
    }
  }, [isAuthenticated]);

  const fetchTasks = useCallback(
    async (params = {}) => {
      if (!isAuthenticated) return [];
      lastQueryRef.current = params;
      setLoading(true);
      setError(null);

      try {
        const data = await taskService.getTasks(params);
        setTasks(data.tasks || []);
        if (data.stats) setStats(data.stats);
        return data.tasks || [];
      } catch (err) {
        const message = getErrorMessage(err, 'Failed to load tasks.');
        setError(message);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated]
  );

  const createTask = useCallback(
    async (payload) => {
      try {
        const data = await taskService.createTask(payload);
        await fetchTasks(lastQueryRef.current);
        toastSuccess('Task created successfully.');
        return data.task;
      } catch (err) {
        const message = getErrorMessage(err, 'Failed to create task.');
        toastError(message);
        throw err;
      }
    },
    [fetchTasks, toastSuccess, toastError]
  );

  const updateTask = useCallback(
    async (id, payload, options = {}) => {
      try {
        const data = await taskService.updateTask(id, payload);
        await fetchTasks(lastQueryRef.current);
        if (!options.silent) {
          toastSuccess(options.successMessage || 'Task updated successfully.');
        }
        return data.task;
      } catch (err) {
        const message = getErrorMessage(err, 'Failed to update task.');
        toastError(message);
        throw err;
      }
    },
    [fetchTasks, toastSuccess, toastError]
  );

  const deleteTask = useCallback(
    async (id) => {
      try {
        await taskService.deleteTask(id);
        await fetchTasks(lastQueryRef.current);
        toastSuccess('Task deleted successfully.');
      } catch (err) {
        const message = getErrorMessage(err, 'Failed to delete task.');
        toastError(message);
        throw err;
      }
    },
    [fetchTasks, toastSuccess, toastError]
  );

  const toggleTaskComplete = useCallback(
    async (task) => {
      const nextStatus = task.status === 'Completed' ? 'To Do' : 'Completed';
      return updateTask(
        task._id,
        { status: nextStatus },
        {
          successMessage:
            nextStatus === 'Completed' ? 'Task marked as completed!' : 'Task reopened.',
        }
      );
    },
    [updateTask]
  );

  const value = useMemo(
    () => ({
      tasks,
      stats,
      loading,
      error,
      fetchTasks,
      fetchStats,
      createTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
    }),
    [
      tasks,
      stats,
      loading,
      error,
      fetchTasks,
      fetchStats,
      createTask,
      updateTask,
      deleteTask,
      toggleTaskComplete,
    ]
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTasks() {
  const ctx = useContext(TaskContext);
  if (!ctx) {
    throw new Error('useTasks must be used within a TaskProvider');
  }
  return ctx;
}
