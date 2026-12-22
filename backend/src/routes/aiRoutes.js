const express = require('express');
const { body } = require('express-validator');
const {
  getAiStatus,
  getConversations,
  createConversation,
  getConversationById,
  deleteConversation,
  clearConversation,
  sendChatMessage,
  executeAction,
  cancelAction,
  getDailySummary,
} = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

// Every AI endpoint requires authentication and strict user-level isolation
router.use(protect);

router.get('/status', getAiStatus);
router.get('/summary', getDailySummary);

router
  .route('/conversations')
  .get(getConversations)
  .post(
    [body('title').optional().trim().isLength({ max: 120 })],
    validateRequest,
    createConversation
  );

router
  .route('/conversations/:id')
  .get(getConversationById)
  .delete(deleteConversation);

router.post('/conversations/:id/clear', clearConversation);

router.post(
  '/chat',
  [
    body('conversationId').optional({ nullable: true, checkFalsy: true }).isString(),
    body('message')
      .trim()
      .notEmpty()
      .withMessage('Please enter a message.')
      .isLength({ max: 2000 })
      .withMessage('Message cannot exceed 2000 characters.'),
  ],
  validateRequest,
  sendChatMessage
);

router.post(
  '/actions/execute',
  [
    body('conversationId').notEmpty().withMessage('conversationId is required.'),
    body('messageId').notEmpty().withMessage('messageId is required.'),
    body('actionId').notEmpty().withMessage('actionId is required.'),
  ],
  validateRequest,
  executeAction
);

router.post(
  '/actions/cancel',
  [
    body('conversationId').notEmpty().withMessage('conversationId is required.'),
    body('messageId').notEmpty().withMessage('messageId is required.'),
    body('actionId').notEmpty().withMessage('actionId is required.'),
  ],
  validateRequest,
  cancelAction
);

module.exports = router;
