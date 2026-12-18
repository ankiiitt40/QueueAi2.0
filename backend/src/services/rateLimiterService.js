import { redisConnection } from '../config/redis.js';

/**
 * RATE LIMITER SERVICE: Guardian of Account Safety
 * Prevents bans by enforcing strict posting cadences.
 */

// CONFIG: Adjust based on account age/authority
const LIMITS = {
  PER_ACCOUNT_HOUR: 5, // Max 5 posts per account per hour (SaaS Safety Buffer)
  GLOBAL_PER_MINUTE: 5  // Max 5 concurrent browser instances globally
};

/**
 * Check if a post is allowed right now
 * @returns { success: boolean, retryAfter: number }
 */
export const checkRateLimit = async (accountId) => {
  const now = Date.now();
  const hourKey = `rl:account:${accountId}:hour`;
  const globalKey = `rl:global:minute`;

  // 1. GLOBAL LIMIT CHECK (Window: 60s)
  const globalCount = await redisConnection.get(globalKey);
  if (globalCount >= LIMITS.GLOBAL_PER_MINUTE) {
    return { success: false, reason: 'GLOBAL_LIMIT', retryAfter: 60000 };
  }

  // 2. ACCOUNT LIMIT CHECK (Window: 1h)
  const accountCount = await redisConnection.get(hourKey);
  if (accountCount >= LIMITS.PER_ACCOUNT_HOUR) {
    const ttl = await redisConnection.ttl(hourKey);
    return { success: false, reason: 'ACCOUNT_LIMIT', retryAfter: ttl * 1000 || 1800000 };
  }

  return { success: true };
};

/**
 * Record a successful post in the rate limiter
 */
export const recordPost = async (accountId) => {
  const hourKey = `rl:account:${accountId}:hour`;
  const globalKey = `rl:global:minute`;

  await Promise.all([
    // Increment account hour count
    redisConnection.incr(hourKey).then(count => {
      if (count === 1) redisConnection.expire(hourKey, 3600);
    }),
    // Increment global minute count
    redisConnection.incr(globalKey).then(count => {
      if (count === 1) redisConnection.expire(globalKey, 60);
    })
  ]);
};
