import api from './api';

export const taskService = {
  async getTasks(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
    );
    const { data } = await api.get('/tasks', { params: cleanParams });
    return data;
  },

  async getStats() {
    const { data } = await api.get('/tasks/stats');
    return data;
  },

  async getTaskById(id) {
    const { data } = await api.get(`/tasks/${id}`);
    return data;
  },

  async createTask(payload) {
    const { data } = await api.post('/tasks', payload);
    return data;
  },

  async updateTask(id, payload) {
    const { data } = await api.put(`/tasks/${id}`, payload);
    return data;
  },

  async deleteTask(id) {
    const { data } = await api.delete(`/tasks/${id}`);
    return data;
  },
};
