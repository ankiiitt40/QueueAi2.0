import cron from 'node-cron';
import { fetchAndProcessTrends } from '../services/trendService.js';
import { logSystem } from '../utils/logger.js';

export const initCronJobs = () => {
  // Run every 1 hour (Minute 0)
  cron.schedule('0 * * * *', async () => {
    logSystem('Starting hourly trend fetcher cron job...');
    try {
      await fetchAndProcessTrends();
    } catch (error) {
      console.error('[Trend Cron] Error:', error.message);
    }
  });

  logSystem('Cron jobs initialized successfully.');
};
