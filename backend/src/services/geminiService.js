const crypto = require('crypto');
const Task = require('../models/Task');

const DEFAULT_MODEL = 'gemini-2.5-flash';
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const getModelName = () => (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();

const getApiKey = () =>
  (process.env.GEMINI_API_KEY || process.env.gemini_api_key || '').trim();

const isGeminiConfigured = () => Boolean(getApiKey());

const getDayBounds = (date = new Date()) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);

  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  return { start, end };
};

const formatIsoDate = (dateValue) => {
  if (!dateValue) return null;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
};

/**
 * Fetches the authenticated user's REAL task data from MongoDB and builds
 * a compact, structured context snapshot for Gemini.
 */
const buildUserTaskSnapshot = async (user) => {
  const now = new Date();
  const { start: todayStart, end: todayEnd } = getDayBounds(now);

  const sevenDaysAgo = new Date(todayStart);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const sevenDaysAhead = new Date(todayEnd);
  sevenDaysAhead.setDate(sevenDaysAhead.getDate() + 7);

  const tasks = await Task.find({ user: user._id })
    .sort({ dueDate: 1, updatedAt: -1 })
    .lean();

  const completedTasks = [];
  const pendingTasks = [];
  const inProgressTasks = [];
  const todoTasks = [];
  const overdueTasks = [];
  const dueTodayTasks = [];
  const upcomingTasks = [];
  const completedTodayTasks = [];
  const completedLast7Days = [];

  const byPriority = { Low: 0, Medium: 0, High: 0 };
  const byCategory = {};

  for (const task of tasks) {
    if (byPriority[task.priority] !== undefined) byPriority[task.priority] += 1;
    const cat = task.category || 'General';
    byCategory[cat] = (byCategory[cat] || 0) + 1;

    if (task.status === 'Completed') {
      completedTasks.push(task);
      const updated = task.updatedAt ? new Date(task.updatedAt) : null;
      if (updated) {
        if (updated >= todayStart && updated <= todayEnd) {
          completedTodayTasks.push(task);
        }
        if (updated >= sevenDaysAgo) {
          completedLast7Days.push(task);
        }
      }
    } else {
      pendingTasks.push(task);
      if (task.status === 'In Progress') inProgressTasks.push(task);
      else todoTasks.push(task);

      if (task.dueDate) {
        const due = new Date(task.dueDate);
        if (due < todayStart) {
          overdueTasks.push(task);
        } else if (due >= todayStart && due <= todayEnd) {
          dueTodayTasks.push(task);
        } else if (due <= sevenDaysAhead) {
          upcomingTasks.push(task);
        }
      }
    }
  }

  const total = tasks.length;
  const completionRate = total > 0 ? Math.round((completedTasks.length / total) * 100) : 0;

  // Compact representation for prompt efficiency (active tasks + recent completed)
  const formatTaskLine = (t) => ({
    id: String(t._id),
    title: t.title,
    status: t.status,
    priority: t.priority,
    category: t.category || 'General',
    dueDate: formatIsoDate(t.dueDate),
    description: t.description ? t.description.slice(0, 140) : '',
    completedOrUpdated: formatIsoDate(t.updatedAt),
  });

  return {
    generatedAt: now.toISOString(),
    today: formatIsoDate(now),
    userName: user.name,
    metrics: {
      total,
      completed: completedTasks.length,
      pending: pendingTasks.length,
      todo: todoTasks.length,
      inProgress: inProgressTasks.length,
      overdue: overdueTasks.length,
      dueToday: dueTodayTasks.length,
      upcoming7Days: upcomingTasks.length,
      completedToday: completedTodayTasks.length,
      completedLast7Days: completedLast7Days.length,
      completionRate,
      byPriority,
      byCategory,
    },
    completedToday: completedTodayTasks.slice(0, 15).map(formatTaskLine),
    pendingList: pendingTasks.slice(0, 40).map(formatTaskLine),
    overdueList: overdueTasks.slice(0, 20).map(formatTaskLine),
    dueTodayList: dueTodayTasks.slice(0, 20).map(formatTaskLine),
    upcomingList: upcomingTasks.slice(0, 20).map(formatTaskLine),
    recentCompletedList: completedTasks
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 15)
      .map(formatTaskLine),
  };
};

const buildSystemPrompt = (snapshot) => {
  const firstName = (snapshot.userName || 'User').split(' ')[0];

  return `You are **TaskFlow AI**, a warm, sharp, concise personal productivity assistant embedded inside the TaskFlow web app.

Today's date: ${snapshot.today}
User: ${snapshot.userName} (address them naturally as ${firstName} when helpful)

Below is the user's REAL, LIVE task data fetched directly from MongoDB right now. NEVER invent tasks, deadlines, or counts that are not in this data.

METRICS:
${JSON.stringify(snapshot.metrics, null, 2)}

ACTIVE / PENDING TASKS (${snapshot.pendingList.length} shown):
${JSON.stringify(snapshot.pendingList, null, 2)}

OVERDUE TASKS:
${JSON.stringify(snapshot.overdueList, null, 2)}

DUE TODAY:
${JSON.stringify(snapshot.dueTodayList, null, 2)}

UPCOMING (Next 7 days):
${JSON.stringify(snapshot.upcomingList, null, 2)}

RECENTLY COMPLETED TASKS:
${JSON.stringify(snapshot.recentCompletedList, null, 2)}

RESPONSE GUIDELINES:
- Ground every recommendation, schedule, priority suggestion, and progress assessment strictly in the REAL data above.
- If the user has 0 tasks or none matching a question, say so honestly and offer to help create their first task.
- Format responses cleanly in **Markdown** (short headings, bullet points, bold task names, crisp tables when helpful). Keep answers actionable and easy to scan.
- Cite exact due dates, priorities, and statuses when referencing tasks.

TASK ACTION PROTOCOL:
You cannot directly modify the database without the user's confirmation. Whenever the user asks you to:
- create a new task from natural language
- update an existing task's title, description, category, priority, status, or due date
- delete an existing task
- break a large task into subtasks (propose creating subtasks as separate tasks)

Explain your suggestion briefly in natural Markdown AND append **exactly one** fenced JSON block at the very end using the exact language tag \`taskflow-actions\`:

\`\`\`taskflow-actions
[
  {
    "type": "create_task",
    "summary": "Create High priority task \"Prepare demo slides\" due 2026-12-25",
    "payload": {
      "title": "Prepare demo slides",
      "description": "Outline key features and screenshots",
      "category": "Work",
      "priority": "High",
      "status": "To Do",
      "dueDate": "2026-12-25"
    }
  }
]
\`\`\`

Allowed action types & payload fields:
1. "create_task": { title (required), description, category, priority ("Low"|"Medium"|"High"), status ("To Do"|"In Progress"|"Completed"), dueDate ("YYYY-MM-DD" or null) }
2. "update_task": { taskId (exact "id" from the task list above), title?, description?, category?, priority?, status?, dueDate? }
3. "delete_task": { taskId (exact "id" from the task list above), title }
4. "create_subtasks": { parentTitle, subtasks: [ { title, description?, category?, priority?, dueDate? } ] } (max 8 subtasks)

IMPORTANT:
- Only include a \`taskflow-actions\` block when the user explicitly requests creating, modifying, deleting, or breaking down tasks into actionable subtasks. Do NOT include it for purely informational questions like "What should I work on today?" unless they also ask to create or change something.
- Always remind the user to click **Confirm** on the card below to apply the change.
- Never claim a task was already created/updated/deleted — always frame it as ready for confirmation.`;
};

/**
 * Extracts and validates any ```taskflow-actions``` JSON block from Gemini's response.
 */
const parseProposedActions = (rawText, validTaskIds = new Set()) => {
  const actionBlockRegex = /```taskflow-actions\s*([\s\S]*?)```/gi;
  const actions = [];

  const cleanContent = rawText.replace(actionBlockRegex, (_full, jsonText) => {
    try {
      const parsed = JSON.parse(jsonText.trim());
      const items = Array.isArray(parsed) ? parsed : [parsed];

      for (const item of items) {
        if (!item || typeof item !== 'object') continue;
        const { type, summary, payload } = item;
        if (!['create_task', 'update_task', 'delete_task', 'create_subtasks'].includes(type)) {
          continue;
        }
        if (!payload || typeof payload !== 'object') continue;

        if (type === 'create_task') {
          if (!payload.title || typeof payload.title !== 'string') continue;
          const sanitized = {
            title: payload.title.trim().slice(0, 120),
            description: typeof payload.description === 'string' ? payload.description.trim().slice(0, 2000) : '',
            category: typeof payload.category === 'string' && payload.category.trim() ? payload.category.trim().slice(0, 50) : 'General',
            priority: Task.PRIORITIES.includes(payload.priority) ? payload.priority : 'Medium',
            status: Task.STATUSES.includes(payload.status) ? payload.status : 'To Do',
            dueDate: /^\d{4}-\d{2}-\d{2}$/.test(payload.dueDate || '') ? payload.dueDate : null,
          };
          actions.push({
            id: crypto.randomUUID(),
            type,
            status: 'pending',
            summary: (typeof summary === 'string' && summary.trim() ? summary.trim() : `Create task "${sanitized.title}"`).slice(0, 300),
            payload: sanitized,
          });
        } else if (type === 'update_task') {
          if (!payload.taskId || !validTaskIds.has(String(payload.taskId))) continue;
          const sanitized = { taskId: String(payload.taskId) };
          if (typeof payload.title === 'string' && payload.title.trim()) sanitized.title = payload.title.trim().slice(0, 120);
          if (typeof payload.description === 'string') sanitized.description = payload.description.trim().slice(0, 2000);
          if (typeof payload.category === 'string' && payload.category.trim()) sanitized.category = payload.category.trim().slice(0, 50);
          if (Task.PRIORITIES.includes(payload.priority)) sanitized.priority = payload.priority;
          if (Task.STATUSES.includes(payload.status)) sanitized.status = payload.status;
          if (payload.dueDate === null || /^\d{4}-\d{2}-\d{2}$/.test(payload.dueDate || '')) {
            sanitized.dueDate = payload.dueDate;
          }
          if (Object.keys(sanitized).length <= 1) continue;
          actions.push({
            id: crypto.randomUUID(),
            type,
            status: 'pending',
            summary: (typeof summary === 'string' && summary.trim() ? summary.trim() : 'Update task').slice(0, 300),
            payload: sanitized,
          });
        } else if (type === 'delete_task') {
          if (!payload.taskId || !validTaskIds.has(String(payload.taskId))) continue;
          actions.push({
            id: crypto.randomUUID(),
            type,
            status: 'pending',
            summary: (typeof summary === 'string' && summary.trim() ? summary.trim() : `Delete task "${payload.title || ''}"`).slice(0, 300),
            payload: {
              taskId: String(payload.taskId),
              title: typeof payload.title === 'string' ? payload.title.trim().slice(0, 120) : '',
            },
          });
        } else if (type === 'create_subtasks') {
          const rawList = Array.isArray(payload.subtasks) ? payload.subtasks : [];
          const subtasks = rawList
            .filter((s) => s && typeof s.title === 'string' && s.title.trim())
            .slice(0, 8)
            .map((s) => ({
              title: s.title.trim().slice(0, 120),
              description: typeof s.description === 'string' ? s.description.trim().slice(0, 2000) : '',
              category: typeof s.category === 'string' && s.category.trim() ? s.category.trim().slice(0, 50) : 'General',
              priority: Task.PRIORITIES.includes(s.priority) ? s.priority : 'Medium',
              status: 'To Do',
              dueDate: /^\d{4}-\d{2}-\d{2}$/.test(s.dueDate || '') ? s.dueDate : null,
            }));
          if (!subtasks.length) continue;
          actions.push({
            id: crypto.randomUUID(),
            type,
            status: 'pending',
            summary: (typeof summary === 'string' && summary.trim()
              ? summary.trim()
              : `Create ${subtasks.length} subtasks${payload.parentTitle ? ` for "${payload.parentTitle}"` : ''}`).slice(0, 300),
            payload: {
              parentTitle: typeof payload.parentTitle === 'string' ? payload.parentTitle.trim().slice(0, 120) : '',
              subtasks,
            },
          });
        }
      }
    } catch {
      // Ignore malformed JSON action blocks cleanly
    }
    return '';
  }).trim();

  return {
    content: cleanContent || 'Here are the suggested task actions for your review.',
    proposedActions: actions,
  };
};

const callGemini = async ({ systemInstruction, contents, jsonMode = false, temperature = 0.5 }) => {
  if (!isGeminiConfigured()) {
    const err = new Error('Gemini API key is not configured on the server. Please add GEMINI_API_KEY to your backend environment variables.');
    err.statusCode = 503;
    throw err;
  }

  const model = getModelName();
  const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(getApiKey())}`;

  const body = {
    system_instruction: {
      parts: [{ text: systemInstruction }],
    },
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens: 1600,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (fetchErr) {
    const err = new Error(
      fetchErr.name === 'AbortError'
        ? 'The AI assistant took too long to respond. Please try again.'
        : 'Unable to reach Gemini API right now. Please try again shortly.'
    );
    err.statusCode = 504;
    throw err;
  } finally {
    clearTimeout(timeout);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const apiMessage = data?.error?.message || `Gemini API returned HTTP ${response.status}`;
    const err = new Error(
      response.status === 429
        ? 'AI rate limit reached. Please wait a few seconds and try again.'
        : response.status === 400 || response.status === 403
        ? `Gemini configuration error: ${apiMessage}`
        : `AI service error: ${apiMessage}`
    );
    err.statusCode = response.status >= 400 && response.status < 600 ? response.status : 502;
    throw err;
  }

  const candidate = data?.candidates?.[0];
  const text = candidate?.content?.parts?.map((p) => p.text || '').join('') || '';

  if (!text.trim()) {
    const err = new Error('The AI assistant returned an empty response. Please try rephrasing your question.');
    err.statusCode = 502;
    throw err;
  }

  return text;
};

const generateChatReply = async ({ user, historyMessages, userMessage }) => {
  const snapshot = await buildUserTaskSnapshot(user);
  const systemInstruction = buildSystemPrompt(snapshot);

  // Include last 12 messages for multi-turn context
  const recentHistory = historyMessages.slice(-12).map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content }],
  }));

  recentHistory.push({
    role: 'user',
    parts: [{ text: userMessage }],
  });

  const rawReply = await callGemini({
    systemInstruction,
    contents: recentHistory,
    temperature: 0.45,
  });

  const validTaskIds = new Set([
    ...snapshot.pendingList.map((t) => t.id),
    ...snapshot.recentCompletedList.map((t) => t.id),
  ]);

  const { content, proposedActions } = parseProposedActions(rawReply, validTaskIds);

  return {
    content,
    proposedActions,
    model: getModelName(),
  };
};

const generateDailySummary = async (user) => {
  const snapshot = await buildUserTaskSnapshot(user);

  const systemInstruction = `You are TaskFlow AI generating a concise, motivating daily productivity summary strictly grounded in the user's real MongoDB task data.
Return valid JSON matching this exact shape:
{
  "headline": "Short 5-10 word encouraging headline reflecting their real status",
  "overview": "2-3 sentence summary of completed today, pending workload, overdue items, and upcoming deadlines.",
  "tomorrowPriorities": [
    { "title": "Task title or focus item", "reason": "Why it matters tomorrow", "priority": "High" }
  ],
  "suggestions": [
    "Specific actionable productivity tip based on their real data",
    "Another concrete tip"
  ],
  "focusTip": "One crisp closing tip for staying on track"
}
Rules:
- Never fabricate tasks that are not in the data.
- Keep tomorrowPriorities to max 4 items and suggestions to max 4 items.
- Use "High", "Medium", or "Low" for priority.`;

  const prompt = `Today is ${snapshot.today}. User: ${snapshot.userName}.
METRICS: ${JSON.stringify(snapshot.metrics)}
COMPLETED TODAY: ${JSON.stringify(snapshot.completedToday)}
OVERDUE: ${JSON.stringify(snapshot.overdueList)}
DUE TODAY: ${JSON.stringify(snapshot.dueTodayList)}
UPCOMING 7 DAYS: ${JSON.stringify(snapshot.upcomingList)}
PENDING TASKS: ${JSON.stringify(snapshot.pendingList.slice(0, 20))}`;

  const raw = await callGemini({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    jsonMode: true,
    temperature: 0.4,
  });

  let aiSummary;
  try {
    aiSummary = JSON.parse(raw);
  } catch {
    aiSummary = {
      headline: 'Your Daily Productivity Brief',
      overview: raw.slice(0, 500),
      tomorrowPriorities: [],
      suggestions: [],
      focusTip: 'Focus on your highest-priority tasks first.',
    };
  }

  return {
    snapshot,
    aiSummary,
    model: getModelName(),
  };
};

module.exports = {
  isGeminiConfigured,
  getModelName,
  buildUserTaskSnapshot,
  generateChatReply,
  generateDailySummary,
};
