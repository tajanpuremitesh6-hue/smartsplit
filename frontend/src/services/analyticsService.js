import { api } from './api';

export const analyticsService = {
  async getAnalytics(params = {}) {
    const { data } = await api.get('/analytics', { params });
    return data;
  },
};
