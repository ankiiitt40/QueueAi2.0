import { Queue } from 'bullmq';
import { redisConnection } from '../config/redis.js';

/**
 * Dead Letter Queue (DLQ)
 * Stores jobs that have failed all retries in the main tweetQueue.
 */
export const dlqQueue = new Queue('deadLetterQueue', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: false // We want to keep failed jobs in DLQ for manual investigation
  }
});

console.log('[DLQ] 💀 Dead Letter Queue initialized');
