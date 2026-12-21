const mongoose = require('mongoose');
const Task = require('../models/Task');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getDayBounds = (date = new Date()) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);

  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  return { start, end };
};

const computeTaskStats = async (userId) => {
  const { start: todayStart } = getDayBounds();

  const tasks = await Task.find({ user: userId })
    .select('status priority category dueDate')
    .lean();

  const stats = {
    total: tasks.length,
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

  const { end: todayEnd } = getDayBounds();

  for (const task of tasks) {
    if (task.status === 'Completed') {
      stats.completed += 1;
    } else if (task.status === 'In Progress') {
      stats.inProgress += 1;
      stats.pending += 1;
    } else {
      stats.todo += 1;
      stats.pending += 1;
    }

    if (stats.byPriority[task.priority] !== undefined) {
      stats.byPriority[task.priority] += 1;
    }

    const cat = task.category || 'General';
    stats.byCategory[cat] = (stats.byCategory[cat] || 0) + 1;

    if (task.dueDate && task.status !== 'Completed') {
      const due = new Date(task.dueDate);
      if (due < todayStart) {
        stats.overdue += 1;
      } else if (due >= todayStart && due <= todayEnd) {
        stats.dueToday += 1;
      } else if (due > todayEnd) {
        stats.upcoming += 1;
      }
    }
  }

  stats.completionRate =
    stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  return stats;
};

const normalizeDueDate = (value) => {
  if (!value) return null;
  // Normalize date-only strings (YYYY-MM-DD) to UTC noon to avoid timezone day shifts
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return new Date(`${value.trim()}T12:00:00.000Z`);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res, next) => {
  try {
    const { title, description, category, priority, status, dueDate } = req.body;

    const task = await Task.create({
      title: title.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      category: category && category.trim() ? category.trim() : 'General',
      priority: priority || 'Medium',
      status: status || 'To Do',
      dueDate: normalizeDueDate(dueDate),
      user: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all tasks for the authenticated user (with filtering, searching, sorting)
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const { search, status, priority, category, view, sortBy, order } = req.query;

    const filter = { user: req.user._id };

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }

    if (status && Task.STATUSES.includes(status)) {
      filter.status = status;
    }

    if (priority && Task.PRIORITIES.includes(priority)) {
      filter.priority = priority;
    }

    if (category && category.trim() && category.trim() !== 'All') {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, 'i');
    }

    const { start: todayStart, end: todayEnd } = getDayBounds();

    if (view === 'today') {
      filter.dueDate = { $gte: todayStart, $lte: todayEnd };
    } else if (view === 'upcoming') {
      filter.dueDate = { $gt: todayEnd };
      filter.status = filter.status || { $ne: 'Completed' };
    } else if (view === 'completed') {
      filter.status = 'Completed';
    } else if (view === 'overdue') {
      filter.dueDate = { $lt: todayStart };
      if (!filter.status) {
        filter.status = { $ne: 'Completed' };
      } else if (filter.status === 'Completed') {
        filter.status = '__none__';
      }
    }

    const sortOrder = order === 'asc' ? 1 : -1;

    let tasks;
    if (sortBy === 'priority') {
      const priorityRank = { High: 3, Medium: 2, Low: 1 };
      const allMatching = await Task.find(filter).sort({ createdAt: -1 }).lean();
      tasks = allMatching.sort(
        (a, b) => (priorityRank[a.priority] - priorityRank[b.priority]) * sortOrder
      );
    } else if (sortBy === 'dueDate') {
      const allMatching = await Task.find(filter).lean();
      tasks = allMatching.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return (new Date(a.dueDate) - new Date(b.dueDate)) * sortOrder;
      });
    } else if (sortBy === 'title') {
      tasks = await Task.find(filter).sort({ title: sortOrder }).lean();
    } else {
      tasks = await Task.find(filter).sort({ createdAt: sortOrder }).lean();
    }

    const stats = await computeTaskStats(req.user._id);

    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
      stats,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get task statistics for the authenticated user
// @route   GET /api/tasks/stats
// @access  Private
const getTaskStats = async (req, res, next) => {
  try {
    const stats = await computeTaskStats(req.user._id);

    res.status(200).json({
      success: true,
      stats,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single task by ID
// @route   GET /api/tasks/:id
// @access  Private
const getTaskById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID format.',
      });
    }

    const task = await Task.findOne({ _id: id, user: req.user._id });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    res.status(200).json({
      success: true,
      task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a task by ID
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID format.',
      });
    }

    const task = await Task.findOne({ _id: id, user: req.user._id });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    const { title, description, category, priority, status, dueDate } = req.body;

    if (title !== undefined) task.title = title.trim();
    if (description !== undefined) task.description = description.trim();
    if (category !== undefined) task.category = category.trim() || 'General';
    if (priority !== undefined) task.priority = priority;
    if (status !== undefined) task.status = status;
    if (dueDate !== undefined) task.dueDate = normalizeDueDate(dueDate);

    await task.save();

    res.status(200).json({
      success: true,
      message: 'Task updated successfully.',
      task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a task by ID
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID format.',
      });
    }

    const task = await Task.findOneAndDelete({ _id: id, user: req.user._id });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully.',
      deletedId: task._id,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTask,
  getTasks,
  getTaskStats,
  getTaskById,
  updateTask,
  deleteTask,
};
