import api from './api';

/**
 * Fetch all linked Twitter accounts for the current user
 */
export const getAccounts = async () => {
  const response = await api.get('/accounts');
  return response.data;
};

/**
 * Disconnect/Delete an account
 */
export const deleteAccount = async (id) => {
  const response = await api.delete(`/accounts/${id}`);
  return response.data;
};
