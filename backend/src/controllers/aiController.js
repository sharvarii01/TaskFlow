const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Task = require('../models/Task');
const {
  isGeminiConfigured,
  getModelName,
  buildUserTaskSnapshot,
  generateChatReply,
  generateDailySummary,
} = require('../services/geminiService');

const normalizeDueDate = (value) => {
  if (!value) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return new Date(`${value.trim()}T12:00:00.000Z`);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const makeConversationTitle = (text) => {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return 'New conversation';
  return clean.length > 52 ? `${clean.slice(0, 49)}...` : clean;
};

// @desc    Check if Gemini AI is configured on the server (never exposes key)
// @route   GET /api/ai/status
// @access  Private
const getAiStatus = async (_req, res) => {
  res.status(200).json({
    success: true,
    configured: isGeminiConfigured(),
    model: getModelName(),
  });
};

// @desc    List authenticated user's AI conversations
// @route   GET /api/ai/conversations
// @access  Private
const getConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ user: req.user._id })
      .sort({ updatedAt: -1 })
      .lean();

    const items = conversations.map((conv) => {
      const msgs = conv.messages || [];
      const lastMsg = msgs.length ? msgs[msgs.length - 1] : null;
      return {
        _id: conv._id,
        title: conv.title,
        messageCount: msgs.length,
        lastMessage: lastMsg ? lastMsg.content.slice(0, 90) : '',
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
      };
    });

    res.status(200).json({
      success: true,
      conversations: items,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new AI conversation
// @route   POST /api/ai/conversations
// @access  Private
const createConversation = async (req, res, next) => {
  try {
    const title = req.body?.title ? makeConversationTitle(req.body.title) : 'New conversation';
    const conversation = await Conversation.create({
      user: req.user._id,
      title,
      messages: [],
    });

    res.status(201).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single conversation scoped to authenticated user
// @route   GET /api/ai/conversations/:id
// @access  Private
const getConversationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
    }

    const conversation = await Conversation.findOne({ _id: id, user: req.user._id });
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }

    res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a conversation scoped to authenticated user
// @route   DELETE /api/ai/conversations/:id
// @access  Private
const deleteConversation = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
    }

    const deleted = await Conversation.findOneAndDelete({ _id: id, user: req.user._id });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Conversation deleted.',
      deletedId: deleted._id,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Clear all messages inside a conversation
// @route   POST /api/ai/conversations/:id/clear
// @access  Private
const clearConversation = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
    }

    const conversation = await Conversation.findOne({ _id: id, user: req.user._id });
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }

    conversation.messages = [];
    conversation.title = 'New conversation';
    await conversation.save();

    res.status(200).json({
      success: true,
      message: 'Conversation cleared.',
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send a chat message to Gemini grounded in user's real MongoDB tasks
// @route   POST /api/ai/chat
// @access  Private
const sendChatMessage = async (req, res, next) => {
  try {
    const { conversationId, message } = req.body;
    const trimmedMessage = message.trim();

    let conversation = null;
    if (conversationId) {
      if (!mongoose.Types.ObjectId.isValid(conversationId)) {
        return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
      }
      conversation = await Conversation.findOne({ _id: conversationId, user: req.user._id });
      if (!conversation) {
        return res.status(404).json({ success: false, message: 'Conversation not found.' });
      }
    } else {
      conversation = await Conversation.create({
        user: req.user._id,
        title: makeConversationTitle(trimmedMessage),
        messages: [],
      });
    }

    const historySnapshot = conversation.messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    // Call Gemini with real MongoDB task context BEFORE saving so failed AI calls don't pollute history
    const { content, proposedActions, model } = await generateChatReply({
      user: req.user,
      historyMessages: historySnapshot,
      userMessage: trimmedMessage,
    });

    if (conversation.messages.length === 0 || conversation.title === 'New conversation') {
      conversation.title = makeConversationTitle(trimmedMessage);
    }

    conversation.messages.push({
      role: 'user',
      content: trimmedMessage,
      proposedActions: [],
    });

    conversation.messages.push({
      role: 'assistant',
      content,
      proposedActions,
    });

    await conversation.save();

    res.status(200).json({
      success: true,
      model,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Execute a user-confirmed AI-proposed task action
// @route   POST /api/ai/actions/execute
// @access  Private
const executeAction = async (req, res, next) => {
  try {
    const { conversationId, messageId, actionId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      user: req.user._id,
    });
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }

    const msg = conversation.messages.id(messageId);
    if (!msg) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    const action = (msg.proposedActions || []).find((a) => a.id === actionId);
    if (!action) {
      return res.status(404).json({ success: false, message: 'Action not found.' });
    }

    if (action.status !== 'pending') {
      return res.status(409).json({
        success: false,
        message: `This action has already been ${action.status}.`,
      });
    }

    let resultMessage = '';
    let createdOrUpdated = null;

    if (action.type === 'create_task') {
      const p = action.payload || {};
      const task = await Task.create({
        title: String(p.title || '').trim(),
        description: typeof p.description === 'string' ? p.description.trim() : '',
        category: p.category && p.category.trim() ? p.category.trim() : 'General',
        priority: Task.PRIORITIES.includes(p.priority) ? p.priority : 'Medium',
        status: Task.STATUSES.includes(p.status) ? p.status : 'To Do',
        dueDate: normalizeDueDate(p.dueDate),
        user: req.user._id,
      });
      createdOrUpdated = task;
      resultMessage = `Created task "${task.title}".`;
    } else if (action.type === 'update_task') {
      const p = action.payload || {};
      if (!mongoose.Types.ObjectId.isValid(p.taskId)) {
        return res.status(400).json({ success: false, message: 'Invalid target task ID.' });
      }
      const task = await Task.findOne({ _id: p.taskId, user: req.user._id });
      if (!task) {
        return res.status(404).json({ success: false, message: 'Target task no longer exists.' });
      }
      if (typeof p.title === 'string' && p.title.trim()) task.title = p.title.trim();
      if (typeof p.description === 'string') task.description = p.description.trim();
      if (typeof p.category === 'string' && p.category.trim()) task.category = p.category.trim();
      if (Task.PRIORITIES.includes(p.priority)) task.priority = p.priority;
      if (Task.STATUSES.includes(p.status)) task.status = p.status;
      if (p.dueDate !== undefined) task.dueDate = normalizeDueDate(p.dueDate);
      await task.save();
      createdOrUpdated = task;
      resultMessage = `Updated task "${task.title}".`;
    } else if (action.type === 'delete_task') {
      const p = action.payload || {};
      if (!mongoose.Types.ObjectId.isValid(p.taskId)) {
        return res.status(400).json({ success: false, message: 'Invalid target task ID.' });
      }
      const deleted = await Task.findOneAndDelete({ _id: p.taskId, user: req.user._id });
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Target task no longer exists.' });
      }
      resultMessage = `Deleted task "${deleted.title}".`;
    } else if (action.type === 'create_subtasks') {
      const p = action.payload || {};
      const list = Array.isArray(p.subtasks) ? p.subtasks.slice(0, 8) : [];
      if (!list.length) {
        return res.status(400).json({ success: false, message: 'No subtasks to create.' });
      }
      const docs = list.map((s) => ({
        title: String(s.title || '').trim(),
        description: typeof s.description === 'string' ? s.description.trim() : '',
        category: s.category && s.category.trim() ? s.category.trim() : 'General',
        priority: Task.PRIORITIES.includes(s.priority) ? s.priority : 'Medium',
        status: 'To Do',
        dueDate: normalizeDueDate(s.dueDate),
        user: req.user._id,
      }));
      const created = await Task.insertMany(docs);
      createdOrUpdated = created;
      resultMessage = `Created ${created.length} subtasks.`;
    }

    action.status = 'confirmed';
    action.resultMessage = resultMessage;
    msg.markModified('proposedActions');
    await conversation.save();

    res.status(200).json({
      success: true,
      message: resultMessage,
      result: createdOrUpdated,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel/dismiss a proposed AI action
// @route   POST /api/ai/actions/cancel
// @access  Private
const cancelAction = async (req, res, next) => {
  try {
    const { conversationId, messageId, actionId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({ success: false, message: 'Invalid conversation ID.' });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      user: req.user._id,
    });
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }

    const msg = conversation.messages.id(messageId);
    if (!msg) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    const action = (msg.proposedActions || []).find((a) => a.id === actionId);
    if (!action) {
      return res.status(404).json({ success: false, message: 'Action not found.' });
    }

    if (action.status !== 'pending') {
      return res.status(409).json({
        success: false,
        message: `This action has already been ${action.status}.`,
      });
    }

    action.status = 'cancelled';
    action.resultMessage = 'Cancelled by user.';
    msg.markModified('proposedActions');
    await conversation.save();

    res.status(200).json({
      success: true,
      message: 'Action cancelled.',
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate AI-powered Daily Productivity Summary from live MongoDB tasks
// @route   GET /api/ai/summary
// @access  Private
const getDailySummary = async (req, res, next) => {
  try {
    if (!isGeminiConfigured()) {
      const snapshot = await buildUserTaskSnapshot(req.user);
      return res.status(200).json({
        success: true,
        configured: false,
        snapshot,
        aiSummary: null,
        message: 'Add GEMINI_API_KEY in backend environment variables to unlock AI insights.',
      });
    }

    const { snapshot, aiSummary, model } = await generateDailySummary(req.user);
    res.status(200).json({
      success: true,
      configured: true,
      model,
      snapshot,
      aiSummary,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
