import api from './api';

/**
 * Fetch jobs with pagination support
 */
export const getJobs = async ({ page = 1, limit = 10, status } = {}) => {
  const response = await api.get('/jobs', {
    params: { page, limit, status }
  });
  return response.data;
};

/**
 * Delete a specific job
 */
export const deleteJob = async (id) => {
  const response = await api.delete(`/jobs/${id}`);
  return response.data;
};

/**
 * Manually publish/retry a job
 */
export const publishJob = async (id) => {
  const response = await api.post(`/jobs/${id}/publish`);
  return response.data;
};
