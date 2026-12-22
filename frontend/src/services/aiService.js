import api from './api';

export const aiService = {
  async getStatus() {
    const { data } = await api.get('/ai/status');
    return data;
  },

  async getConversations() {
    const { data } = await api.get('/ai/conversations');
    return data;
  },

  async createConversation(title) {
    const { data } = await api.post('/ai/conversations', title ? { title } : {});
    return data;
  },

  async getConversationById(id) {
    const { data } = await api.get(`/ai/conversations/${id}`);
    return data;
  },

  async deleteConversation(id) {
    const { data } = await api.delete(`/ai/conversations/${id}`);
    return data;
  },

  async clearConversation(id) {
    const { data } = await api.post(`/ai/conversations/${id}/clear`);
    return data;
  },

  async sendMessage({ conversationId, message }) {
    const { data } = await api.post(
      '/ai/chat',
      { conversationId: conversationId || null, message },
      { timeout: 45000 }
    );
    return data;
  },

  async executeAction({ conversationId, messageId, actionId }) {
    const { data } = await api.post('/ai/actions/execute', {
      conversationId,
      messageId,
      actionId,
    });
    return data;
  },

  async cancelAction({ conversationId, messageId, actionId }) {
    const { data } = await api.post('/ai/actions/cancel', {
      conversationId,
      messageId,
      actionId,
    });
    return data;
  },

  async getDailySummary() {
    const { data } = await api.get('/ai/summary', { timeout: 45000 });
    return data;
  },
};
