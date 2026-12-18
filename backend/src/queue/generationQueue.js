import { Queue } from 'bullmq';
import { redisConnection } from '../config/redis.js';

export const generationQueue = new Queue('generation-v4', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: 'exponential', delay: 3000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 100 },
  },
});
