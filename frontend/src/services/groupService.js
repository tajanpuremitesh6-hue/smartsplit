import { api } from './api';

export const groupService = {
  async list() {
    const { data } = await api.get('/groups');
    return data;
  },
  async getById(groupId) {
    const { data } = await api.get(`/groups/${groupId}`);
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/groups', payload);
    return data;
  },
  async update(groupId, payload) {
    const { data } = await api.patch(`/groups/${groupId}`, payload);
    return data;
  },
  async remove(groupId) {
    const { data } = await api.delete(`/groups/${groupId}`);
    return data;
  },
  async addMember(groupId, email) {
    const { data } = await api.post(`/groups/${groupId}/members`, { email });
    return data;
  },
  async removeMember(groupId, userId) {
    const { data } = await api.delete(`/groups/${groupId}/members/${userId}`);
    return data;
  },
};
