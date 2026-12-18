import { redisConnection } from '../config/redis.js';

const BETA_DEFAULTS = {
  maxAccountsPerUser: Number(process.env.BETA_MAX_ACCOUNTS) || 1,
  maxGeneratedPerDay: Number(process.env.BETA_MAX_GEN_PER_DAY) || 20,
  maxPublicationsTotal: Number(process.env.BETA_MAX_PUB_TOTAL) || 3,
  globalBudgetUsd: Number(process.env.BETA_GLOBAL_BUDGET_USD) || 5,
  postCostUsd: 0.015,
};

export const isFreeBeta = () => process.env.FREE_BETA_MODE !== 'false';

export async function reserveGenerationQuota(userId, count = 1) {
  if (!isFreeBeta()) return { allowed: true };
  const day = new Date().toISOString().slice(0, 10);
  const key = `quota:gen:${userId}:${day}`;
  const next = await redisConnection.incrby(key, count);
  if (next === count) await redisConnection.expire(key, 86400);
  if (next > BETA_DEFAULTS.maxGeneratedPerDay) {
    await redisConnection.decrby(key, count);
    return { allowed: false, reason: 'BETA_DAILY_GENERATION_LIMIT_REACHED' };
  }
  return { allowed: true, remaining: BETA_DEFAULTS.maxGeneratedPerDay - next };
}

export async function reservePublicationQuota(userId, units = 1, postId = null, isByo = false) {
  if (!isFreeBeta() || isByo) return { allowed: true };
  if (postId) {
    const seen = await redisConnection.set(`quota:pub:reserved:${postId}`, '1', 'EX', 86400, 'NX');
    if (!seen) return { allowed: true, deduplicated: true };
  }
  const userKey = `quota:pub:${userId}`;
  const globalKey = 'quota:global:usd_cents';
  const costCents = Math.round(BETA_DEFAULTS.postCostUsd * 100 * units);
  const globalMaxCents = Math.round(BETA_DEFAULTS.globalBudgetUsd * 100);

  const userTotal = await redisConnection.incrby(userKey, units);
  if (userTotal > BETA_DEFAULTS.maxPublicationsTotal) {
    await redisConnection.decrby(userKey, units);
    return { allowed: false, reason: 'BETA_PUBLICATION_LIMIT_REACHED' };
  }

  const globalTotal = await redisConnection.incrby(globalKey, costCents);
  if (globalTotal > globalMaxCents) {
    await redisConnection.decrby(globalKey, costCents);
    await redisConnection.decrby(userKey, units);
    return { allowed: false, reason: 'GLOBAL_API_BUDGET_EXHAUSTED' };
  }

  return { allowed: true, remaining: BETA_DEFAULTS.maxPublicationsTotal - userTotal };
}
