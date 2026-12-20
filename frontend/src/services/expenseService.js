import { api } from './api';

export const expenseService = {
  async list(params = {}) {
    const { data } = await api.get('/expenses', { params });
    return data;
  },
  async getById(expenseId) {
    const { data } = await api.get(`/expenses/${expenseId}`);
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/expenses', payload);
    return data;
  },
  async update(expenseId, payload) {
    const { data } = await api.patch(`/expenses/${expenseId}`, payload);
    return data;
  },
  async remove(expenseId) {
    const { data } = await api.delete(`/expenses/${expenseId}`);
    return data;
  },
};
