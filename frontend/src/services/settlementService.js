import { api } from './api';

export const settlementService = {
  async list(params = {}) {
    const { data } = await api.get('/settlements', { params });
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/settlements', payload);
    return data;
  },
  async remove(settlementId) {
    const { data } = await api.delete(`/settlements/${settlementId}`);
    return data;
  },
};
