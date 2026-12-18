import { Queue } from 'bullmq';
import { redisConnection } from '../config/redis.js';
import Post from '../models/Post.js';
import TwitterAccount from '../models/TwitterAccount.js';
import { notifyUser } from './socketService.js';
import { AppError } from '../utils/AppError.js';

export const publication = new Queue('publication-v4', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 4, backoff: { type: 'exponential', delay: 5000, jitter: 0.3 },
    removeOnComplete: true, removeOnFail: { age: 604800 }
  }
});
export const mode = () => process.env.TEST_MODE === 'true' ? 'simulation' :
  process.env.PUBLICATION_MODE === 'official' ? 'official' : 'manual';

export async function registerPost(post) {
  const jobId = 'post_' + post.id;
  const data = { simulation: post.executionMode === 'simulation', postId: post.id, accountId: String(post.accountId), userId: String(post.userId) };
  const delay = Math.max(0, +post.scheduledAt - Date.now());
  let job = await publication.getJob(jobId);
  if (job && await job.isFailed()) {
    if (post.lastError !== 'RETRY_REQUESTED') {
      await Post.updateOne({ _id: post.id, status: 'scheduled' }, { status: 'failed', lastError: 'QUEUE_ATTEMPTS_EXHAUSTED' });
      return 'failed';
    }
    await job.remove();
    job = null;
  }
  job ||= await publication.add('publish', data, { jobId, delay });
  if (await job.isDelayed()) {
    if (!delay) await job.promote().catch(async err => {
      if (await job.isDelayed()) throw err;
    });
    else if (Math.abs(job.timestamp + job.delay - +post.scheduledAt) > 1000) await job.changeDelay(delay);
  }
  const registered = await job.getState();
  if (!['waiting','active','delayed','prioritized','waiting-children'].includes(registered)) {
    const current = await Post.findById(post.id);
    if (!current?.registeredAt || current.status === 'scheduled') throw Error('REGISTRATION_UNCONFIRMED');
    return current.status;
  }
  await Post.updateOne({ _id: post.id }, { queueJobId: jobId, registeredAt: new Date() });
  notifyUser(post.userId, 'post.updated', { postId: post.id });
  return registered;
}

export const changePost = action => async (req, res, next) => {
  try {
    const userId = req.user._id;
    const ids = await TwitterAccount.distinct('_id', { user: userId });
    const filter = { _id: req.params.id, accountId: { $in: ids }, status: action === 'retry' ? { $in: ['failed','requires_reauth'] } : 'scheduled' };
    if (action !== 'cancel') {
      const candidate = await Post.findOne(filter).select('accountId');
      if (!candidate) throw new AppError('Post not found or no longer eligible', 409);
      const account = await TwitterAccount.findOne({ _id: candidate.accountId, user: userId });
      if (!account?.isActive || account.settings?.paused) throw new AppError('Account unavailable or paused', 409);
    }
    const update = { userId, executionVersion: 4 };
    if (action !== 'cancel') filter.executionVersion = 4;
    if (action === 'cancel') update.status = 'cancelled';
    else {
      update.scheduledAt = action === 'edit' ? new Date(req.body.scheduledTime) : new Date();
      if (action === 'edit' && !(+update.scheduledAt > Date.now())) throw new AppError('Choose a future time', 400);
      if (req.body?.tweet !== undefined && action === 'edit') {
        if (typeof req.body.tweet !== 'string' || !req.body.tweet.trim() || req.body.tweet.length > 280) throw new AppError('Invalid text', 400);
        update.content = req.body.tweet;
      }
      if (action === 'retry') {
        filter.externalIds = { $in: [null, []] };
        Object.assign(update, { status: 'scheduled', lastError: 'RETRY_REQUESTED', failureReason: null });
      }
    }
    const post = await Post.findOneAndUpdate(filter, update, { returnDocument: 'after' });
    if (!post) throw new AppError('Post not found or no longer eligible', 409);
    if (action === 'cancel') {
      await publication.remove('post_' + post.id).catch(() => {});
      notifyUser(userId, 'post.updated', { postId: post.id });
      return res.json({ success: true, post });
    }
    const queueState = await registerPost(post).catch(() => 'registration_pending');
    res.status(202).json({ success: true, post, queueState });
  } catch (error) { next(error); }
};
