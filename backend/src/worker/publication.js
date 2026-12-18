import { refreshAccessToken } from '../services/twitterAuthService.js';
import { Worker, DelayedError, UnrecoverableError } from 'bullmq';
import { randomUUID } from 'node:crypto';
import { redisConnection as redis } from '../config/redis.js';
import { browserPostTweet } from '../services/playwrightService.js';
import { reservePublicationQuota } from '../services/usageService.js';
import Post from '../models/Post.js';
import TwitterAccount from '../models/TwitterAccount.js';
import { notifyUser } from '../services/socketService.js';
import { submit, validateText } from '../services/outcome.js';

const leaseScript = "if redis.call('get',KEYS[1]) == ARGV[1] then return redis.call('pexpire',KEYS[1],ARGV[2]) else return 0 end";
export async function execute(job, token) {
  const { postId, accountId, userId } = job.data;
  if (![postId, accountId, userId].every(id => /^[a-f0-9]{24}$/.test(id)) || job.id !== 'post_' + postId) throw new UnrecoverableError('INVALID_PAYLOAD');
  const key = 'publish-lock:' + accountId;
  const claim = randomUUID();
  if (!await redis.set(key, claim, 'PX', 60000, 'NX')) {
    await job.moveToDelayed(Date.now() + 2000 + Math.floor(Math.random() * 1000), token);
    throw new DelayedError();
  }
  const renew = ttl => redis.eval(leaseScript, 1, key, claim, ttl);
  let lost = false;
  const timer = setInterval(() => renew(60000).then(ok => { if (!ok) lost = true; }).catch(() => { lost = true; }), 15000);
  const started = Date.now();
  try {
    const post = await Post.findOneAndUpdate({
      _id: postId, accountId, userId, executionVersion: 4, status: 'scheduled', scheduledAt: { $lte: new Date() }
    }, { $inc: { attemptCount: 1 }, claim, registeredAt: new Date(), queueJobId: job.id, status: 'processing' }, { returnDocument: 'after' });
    if (!post) {
      if (!await Post.exists({ _id: postId, accountId, userId })) throw new UnrecoverableError('POST_NOT_FOUND');
      return;
    }
    const filter = { _id: postId, claim, status: 'processing' };
    notifyUser(userId, 'post.updated', { postId, accountId, status: 'processing' });
    const account = await TwitterAccount.findOne({ _id: accountId, user: userId }).select('+accessToken +refreshToken +sessionData');
    const configuredMode = process.env.PUBLICATION_MODE || 'manual';
    const hasSessionData = Boolean(account?.sessionData);
    const hasOAuth = Boolean(account?.accessToken);
    console.info(JSON.stringify({
      event: 'ROUTING_DECISION',
      postId,
      queueJobId: job.id,
      persistedMode: post.executionMode || 'unknown',
      configuredMode,
      accountActive: Boolean(account?.isActive),
      hasSessionData,
      hasOAuth,
      selectedAdapter: hasSessionData ? 'playwright' : (post.executionMode === 'official' && configuredMode === 'official' ? 'official_api' : 'manual_handoff')
    }));
    let result, accessToken;
    if (!account || !account.isActive || account.settings?.paused) result = { status: 'failed', lastError: 'ACCOUNT_UNAVAILABLE' };
    else if (!validateText(post.content)) result = { status: 'failed', lastError: 'INVALID_CONTENT' };
    else if (post.imagePath || post.mediaName || post.imagePrompt) result = { status: 'manual', lastError: 'ATTACH_MEDIA_MANUALLY' };
    else if (account.sessionData) {
      if (lost || !await renew(60000)) throw Error('LEASE_LOST');
      if (!(await Post.updateOne(filter, { status: 'posting' })).modifiedCount) return;
      filter.status = 'posting';
      result = await browserPostTweet(account, Array.isArray(post.content) ? post.content[0] : post.content);
    }
    else if (post.executionMode === 'official' && configuredMode !== 'official')
      result = { status: 'manual', lastError: 'INTEGRATION_UNAVAILABLE' };
    else if (post.executionMode !== 'official' || configuredMode !== 'official' || process.env.TEST_MODE === 'true')
      result = { status: 'manual', lastError: 'MANUAL_PUBLICATION_REQUIRED' };
    else if (!(accessToken = await refreshAccessToken(account))) result = { status: 'requires_reauth', lastError: 'REAUTHORIZE_X' };
    else {
      const parts = [post.content].flat();
      const quota = await reservePublicationQuota(userId, parts.length, postId, account.credentialSource === 'custom');
      if (!quota.allowed) {
        result = { status: 'failed', lastError: quota.reason };
      } else {
        if (lost || !await renew(60000)) throw Error('LEASE_LOST');
        if (!(await Post.updateOne(filter, { status: 'posting' })).modifiedCount) return;
        filter.status = 'posting';
        result = await submit(parts, async (text, parent) => {
          if (lost || !await renew(60000)) throw Error();
          const res = await fetch('https://api.x.com/2/tweets', {
            method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
            headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, reply: parent ? { in_reply_to_tweet_id: parent } : undefined })
          });
          console.info(JSON.stringify({ event: 'X_API_RESPONSE', postId, httpStatus: res.status }));
          return res;
        });
      }
    }
    if (result.status === 'requires_reauth') {
      if (accessToken) await TwitterAccount.updateOne({ _id: accountId, updatedAt: account.updatedAt }, { needsReconnect: true }).catch(() => {});
      notifyUser(userId, 'account:updated', { accountId });
    }
    await Post.updateOne(filter, { $set: { ...result, failureReason: result.lastError || null }, $unset: { claim: 1 } });
    const event = { accountId, postId, queueJobId: job.id, status: result.status, attempt: post.attemptCount, elapsedMs: Date.now() - started, errorCode: result.lastError };
    console.info(JSON.stringify(event));
    if (process.env.QUEUEAI_RECEIPT_BUCKET || process.env.QUEUEAI_CLOUDWATCH === 'true') {
      import('../services/aws.js').then(({ telemetry }) => telemetry(event)).catch(() => console.warn('Telemetry unavailable'));
    }
    notifyUser(userId, 'post.updated', event);
  } catch (err) {
    // No transition out of submitting here: an interrupted send is uncertain.
    await Post.updateOne({ _id: postId, status: 'processing', claim }, {
      status: job.attemptsMade + 1 >= job.opts.attempts ? 'failed' : 'scheduled',
      lastError: 'PRE_SUBMISSION_FAILURE', $unset: { claim: 1 }
    }).catch(() => {});
    throw err;
  } finally {
    clearInterval(timer);
    await renew(0).catch(() => {});
  }
}
export const start = connection => new Worker('publication-v4', execute, { connection, concurrency: 4 });
