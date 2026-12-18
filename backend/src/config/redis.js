import Redis from 'ioredis';
import { config } from './env.js';

export const redisConnection = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 1,
  enableReadyCheck: true,    // Required for Upstash
  connectTimeout: 8000,      // More time to establish connection
  keepAlive: 10000,           // Keep connection warm
  tls: config.redisUrl.startsWith('rediss://') ? { rejectUnauthorized: true } : undefined,
  retryStrategy: times => Math.min(times * 250, 5000) + Math.floor(Math.random() * 200)
});
redisConnection.on('error', error => console.error('[Redis]', error.code || 'CONNECTION_FAILURE'));
