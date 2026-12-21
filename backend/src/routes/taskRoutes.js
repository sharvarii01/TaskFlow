const express = require('express');
const { body } = require('express-validator');
const Task = require('../models/Task');
const {
  createTask,
  getTasks,
  getTaskStats,
  getTaskById,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

// All task routes require authentication
router.use(protect);

const createValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Task title is required.')
    .isLength({ max: 120 })
    .withMessage('Task title cannot exceed 120 characters.'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters.'),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Category cannot exceed 50 characters.'),
  body('priority')
    .optional()
    .isIn(Task.PRIORITIES)
    .withMessage('Priority must be Low, Medium, or High.'),
  body('status')
    .optional()
    .isIn(Task.STATUSES)
    .withMessage('Status must be To Do, In Progress, or Completed.'),
  body('dueDate')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('Please provide a valid due date.'),
];

const updateValidation = [
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Task title cannot be empty.')
    .isLength({ max: 120 })
    .withMessage('Task title cannot exceed 120 characters.'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters.'),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Category cannot exceed 50 characters.'),
  body('priority')
    .optional()
    .isIn(Task.PRIORITIES)
    .withMessage('Priority must be Low, Medium, or High.'),
  body('status')
    .optional()
    .isIn(Task.STATUSES)
    .withMessage('Status must be To Do, In Progress, or Completed.'),
  body('dueDate')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('Please provide a valid due date.'),
];

router.get('/stats', getTaskStats);
router.route('/').get(getTasks).post(createValidation, validateRequest, createTask);
router
  .route('/:id')
  .get(getTaskById)
  .put(updateValidation, validateRequest, updateTask)
  .delete(deleteTask);

module.exports = router;
