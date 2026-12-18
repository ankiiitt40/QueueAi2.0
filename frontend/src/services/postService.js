import api from './api';

export const getPostStats = async () => {
  const response = await api.get('/posts/stats');
  return response.data;
};

export const getPostHistory = async (params) => {
  const response = await api.get('/posts/history', { params });
  return response.data;
};

export const generatePost = async (accountId) => {
  const response = await api.post('/posts/generate', { accountId });
  return response.data;
};

export const deployPost = async (id) => {
  const response = await api.post(`/posts/${id}/post`);
  return response.data;
};

export const deletePost = async (id) => {
  const response = await api.delete(`/posts/${id}`);
  return response.data;
};
