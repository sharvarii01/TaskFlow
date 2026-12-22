import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarRange,
  History,
  ListChecks,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import AiMessageBubble from '../components/ai/AiMessageBubble';
import ConversationSidebar from '../components/ai/ConversationSidebar';
import DailySummaryPanel from '../components/ai/DailySummaryPanel';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { aiService } from '../services/aiService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';
import { useToast } from '../context/ToastContext';

const SUGGESTED_QUESTIONS = [
  'What should I work on today?',
  'Which tasks are overdue?',
  'What are my highest-priority tasks?',
  'Help me organize my week.',
  'How productive was I this week?',
  'Am I falling behind my deadlines?',
];

const QUICK_ACTIONS = [
  {
    label: 'Create a task',
    icon: MessageSquarePlus,
    prompt: 'Create a new task for me: review my project roadmap by tomorrow with High priority in Work.',
  },
  {
    label: 'Break down a task',
    icon: Wand2,
    prompt: 'Look at my highest-priority pending task and break it into clear subtasks with suggested deadlines.',
  },
  {
    label: 'Daily task plan',
    icon: CalendarRange,
    prompt: 'Generate a realistic, prioritized daily task plan for today based on my current tasks and deadlines.',
  },
  {
    label: 'Summarize tasks',
    icon: ListChecks,
    prompt: 'Give me a crisp summary of my completed, in-progress, pending, and overdue tasks.',
  },
];

export default function AssistantPage() {
  const { user } = useAuth();
  const { fetchStats } = useTasks();
  const { toastSuccess, toastError, toastInfo } = useToast();

  const [tab, setTab] = useState('chat');
  const [aiStatus, setAiStatus] = useState({ configured: true, model: 'gemini-2.5-flash' });

  const [conversations, setConversations] = useState([]);
  const [convsLoading, setConvsLoading] = useState(true);
  const [activeConv, setActiveConv] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [busyActionId, setBusyActionId] = useState(null);

  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [dialogBusy, setDialogBusy] = useState(false);

  const [summaryData, setSummaryData] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const userInitials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const loadConversations = useCallback(async () => {
    setConvsLoading(true);
    try {
      const data = await aiService.getConversations();
      setConversations(data.conversations || []);
      return data.conversations || [];
    } catch {
      return [];
    } finally {
      setConvsLoading(false);
    }
  }, []);

  const selectConversation = useCallback(
    async (id) => {
      try {
        setChatError('');
        const data = await aiService.getConversationById(id);
        setActiveConv(data.conversation);
      } catch (err) {
        toastError(getErrorMessage(err, 'Failed to load conversation.'));
      }
    },
    [toastError]
  );

  useEffect(() => {
    aiService.getStatus().then((res) => setAiStatus(res)).catch(() => {});
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (tab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeConv?.messages?.length, sending, tab]);

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError('');
    try {
      const data = await aiService.getDailySummary();
      setSummaryData(data);
    } catch (err) {
      setSummaryError(getErrorMessage(err, 'Unable to load daily summary.'));
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'summary' && !summaryData && !summaryLoading) {
      loadSummary();
    }
  }, [tab, summaryData, summaryLoading, loadSummary]);

  const handleNewChat = () => {
    setActiveConv(null);
    setChatError('');
    setTab('chat');
    setHistoryOpen(false);
    inputRef.current?.focus();
  };

  const handleSend = async (textOverride) => {
    const text = (typeof textOverride === 'string' ? textOverride : input).trim();
    if (!text || sending) return;

    setTab('chat');
    setInput('');
    setChatError('');
    setSending(true);

    // Optimistic preview while waiting for Gemini
    const tempId = `temp-${Date.now()}`;
    setActiveConv((prev) => ({
      ...(prev || { _id: null, title: text.slice(0, 52), messages: [] }),
      messages: [
        ...(prev?.messages || []),
        { _id: tempId, role: 'user', content: text, proposedActions: [] },
      ],
    }));

    try {
      const data = await aiService.sendMessage({
        conversationId: activeConv?._id || null,
        message: text,
      });
      setActiveConv(data.conversation);
      loadConversations();
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to get AI response.');
      setChatError(message);
      // Roll back optimistic message
      setActiveConv((prev) =>
        prev
          ? { ...prev, messages: prev.messages.filter((m) => m._id !== tempId) }
          : null
      );
      setInput(text);
    } finally {
      setSending(false);
    }
  };

  const handleConfirmAction = async (messageId, actionId) => {
    if (!activeConv?._id) return;
    setBusyActionId(actionId);
    try {
      const data = await aiService.executeAction({
        conversationId: activeConv._id,
        messageId,
        actionId,
      });
      setActiveConv(data.conversation);
      toastSuccess(data.message || 'Action applied!');
      fetchStats();
      setSummaryData(null);
    } catch (err) {
      toastError(getErrorMessage(err, 'Could not apply action.'));
    } finally {
      setBusyActionId(null);
    }
  };

  const handleCancelAction = async (messageId, actionId) => {
    if (!activeConv?._id) return;
    setBusyActionId(actionId);
    try {
      const data = await aiService.cancelAction({
        conversationId: activeConv._id,
        messageId,
        actionId,
      });
      setActiveConv(data.conversation);
      toastInfo('Action cancelled.');
    } catch (err) {
      toastError(getErrorMessage(err, 'Could not cancel action.'));
    } finally {
      setBusyActionId(null);
    }
  };

  const handleClearConfirm = async () => {
    if (!activeConv?._id) return;
    setDialogBusy(true);
    try {
      const data = await aiService.clearConversation(activeConv._id);
      setActiveConv(data.conversation);
      loadConversations();
      toastSuccess('Conversation cleared.');
      setClearDialogOpen(false);
    } catch (err) {
      toastError(getErrorMessage(err, 'Failed to clear conversation.'));
    } finally {
      setDialogBusy(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDialogBusy(true);
    try {
      await aiService.deleteConversation(deleteTarget._id);
      if (activeConv?._id === deleteTarget._id) {
        setActiveConv(null);
      }
      await loadConversations();
      toastSuccess('Conversation deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toastError(getErrorMessage(err, 'Failed to delete conversation.'));
    } finally {
      setDialogBusy(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const messages = activeConv?.messages || [];

  return (
    <AppShell
      title="AI Productivity Assistant"
      subtitle="Task-aware coaching powered by Gemini and your live MongoDB tasks"
      showNewTaskButton={false}
    >
      <div className="space-y-4">
        {/* Top bar: Mode Tabs + History / Clear controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-surface-border bg-white p-1 shadow-card">
            <button
              type="button"
              onClick={() => setTab('chat')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-all ${
                tab === 'chat'
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              Chat
            </button>
            <button
              type="button"
              onClick={() => setTab('summary')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-all ${
                tab === 'summary'
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <CalendarRange className="h-4 w-4" />
              Daily Summary
            </button>
          </div>

          {tab === 'chat' && (
            <div className="flex items-center gap-2">
              {activeConv?._id && messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setClearDialogOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear chat
                </button>
              )}
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 xl:hidden"
              >
                <History className="h-3.5 w-3.5" />
                History
              </button>
            </div>
          )}
        </div>

        {/* Missing GEMINI_API_KEY banner */}
        {!aiStatus.configured && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Gemini API key not configured yet</p>
              <p className="mt-0.5 text-xs text-amber-700">
                Add <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">GEMINI_API_KEY</code> in{' '}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">backend/.env</code> (and Vercel Environment Variables for production) to enable AI chat and personalized summaries.
              </p>
            </div>
          </div>
        )}

        {tab === 'summary' ? (
          <DailySummaryPanel
            data={summaryData}
            loading={summaryLoading}
            error={summaryError}
            onRefresh={loadSummary}
            onAskAi={(prompt) => handleSend(prompt)}
          />
        ) : (
          <div className="flex h-[calc(100vh-14.5rem)] min-h-[520px] gap-4">
            {/* Main Chat Panel */}
            <section className="tf-card flex min-w-0 flex-1 flex-col overflow-hidden">
              {/* Chat Header */}
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-blue-500 text-white shadow-sm">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-slate-900">
                      {activeConv?.title || 'TaskFlow AI'}
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Synced with your live MongoDB tasks · {aiStatus.model}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleNewChat}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-100"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">New Chat</span>
                </button>
              </div>

              {/* Messages area */}
              <div className="flex-1 space-y-4 overflow-y-auto bg-surface-canvas/50 p-4 sm:p-5">
                {messages.length === 0 && !sending ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-blue-500 text-white shadow-soft">
                      <Sparkles className="h-7 w-7" />
                    </div>
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      How can I help you own your time today, {user?.name?.split(' ')[0] || 'there'}?
                    </h3>
                    <p className="mt-1.5 max-w-md text-sm text-slate-500">
                      I can read your real tasks, spot overdue deadlines, prioritize your week, break big goals into subtasks, and create or update tasks after your confirmation.
                    </p>

                    {/* Suggested questions */}
                    <div className="mt-6 grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
                      {SUGGESTED_QUESTIONS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => handleSend(q)}
                          className="rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:bg-brand-50/40 hover:text-brand-700"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {messages.map((msg, idx) => (
                      <AiMessageBubble
                        key={msg._id || idx}
                        message={msg}
                        userInitials={userInitials}
                        busyActionId={busyActionId}
                        onConfirmAction={handleConfirmAction}
                        onCancelAction={handleCancelAction}
                      />
                    ))}

                    {sending && (
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-blue-500 text-white shadow-sm">
                          <Sparkles className="h-4 w-4" />
                        </div>
                        <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-surface-border bg-white px-4 py-3.5 shadow-card">
                          <span className="h-2 w-2 animate-bounce rounded-full bg-brand-400 [animation-delay:-0.3s]" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-brand-500 [animation-delay:-0.15s]" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-blue-500" />
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              {/* Error banner */}
              {chatError && (
                <div className="flex items-center gap-2 border-t border-rose-100 bg-rose-50 px-4 py-2 text-xs text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span className="flex-1">{chatError}</span>
                </div>
              )}

              {/* Quick actions + Composer */}
              <div className="border-t border-slate-100 bg-white p-3 sm:p-4">
                <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-1">
                  {QUICK_ACTIONS.map((action) => {
                    const Icon = action.icon;
                    return (
                      <button
                        key={action.label}
                        type="button"
                        disabled={sending}
                        onClick={() => handleSend(action.prompt)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-surface-canvas px-3 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-50"
                      >
                        <Icon className="h-3 w-3" />
                        {action.label}
                      </button>
                    );
                  })}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="flex items-end gap-2"
                >
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask about your tasks, deadlines, priorities, or request an action..."
                    disabled={sending}
                    className="tf-input max-h-32 min-h-[44px] flex-1 resize-none py-2.5"
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    aria-label="Send message"
                    className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white shadow-sm transition-all hover:bg-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </section>

            {/* Conversation History Sidebar */}
            <ConversationSidebar
              conversations={conversations}
              activeId={activeConv?._id || null}
              loading={convsLoading}
              open={historyOpen}
              onClose={() => setHistoryOpen(false)}
              onSelect={selectConversation}
              onNewChat={handleNewChat}
              onDelete={(conv) => setDeleteTarget(conv)}
            />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={clearDialogOpen}
        title="Clear conversation"
        description="Are you sure you want to remove all messages in this conversation? This cannot be undone."
        confirmLabel="Clear chat"
        loading={dialogBusy}
        onConfirm={handleClearConfirm}
        onCancel={() => !dialogBusy && setClearDialogOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete conversation"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}" and all its messages?`
            : ''
        }
        confirmLabel="Delete"
        loading={dialogBusy}
        onConfirm={handleDeleteConfirm}
        onCancel={() => !dialogBusy && setDeleteTarget(null)}
      />
    </AppShell>
  );
}
