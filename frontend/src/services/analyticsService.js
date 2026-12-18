import api from './api';

/**
 * Fetch performance analytics for a specific account
 */
export const getAnalytics = async (accountId) => {
  const response = await api.get(`/analytics?accountId=${accountId}`);
  return response.data;
};
