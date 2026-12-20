import { api } from './api';

export const aiService = {
  async parseExpense({ text, groupId }) {
    const { data } = await api.post('/ai/parse-expense', { text, groupId });
    return data;
  },
  async suggestCategory({ title, description }) {
    const { data } = await api.post('/ai/suggest-category', { title, description });
    return data;
  },
  async getInsights({ range = '6m', groupId } = {}) {
    const { data } = await api.post('/ai/insights', { range, groupId });
    return data;
  },
};
