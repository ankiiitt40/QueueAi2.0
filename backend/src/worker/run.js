import { progress } from '../services/progress.js';
import { validateIndexes } from '../services/indexes.js';
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { redisConnection as redis } from '../config/redis.js';
import { publication, registerPost } from '../services/execution.js';
import { generationQueue } from '../queue/generationQueue.js';
import Post from '../models/Post.js';
import Campaign from '../models/Campaign.js';

const role = process.argv[2];
await Promise.all([connectDB(), redis.ping()]);
await validateIndexes(true);
let worker, timer, connection, current;
async function reconcile() {
  if (!await redis.set('queueai:reconcile:tick', '1', 'PX', 25000, 'NX')) return;
  const stale = { executionVersion: 4, updatedAt: { $lt: new Date(Date.now() - 600000) }, claim: { $exists: true } };
  await Post.updateMany({ ...stale, status: 'posting' }, { status: 'unknown_outcome', lastError: 'SUBMISSION_INTERRUPTED', $unset: { claim: 1 } });
  await Post.updateMany({ ...stale, status: 'processing' }, { status: 'scheduled', $unset: { claim: 1 } });
  for await (const campaign of Campaign.find({ generationVersion: 4, status: 'GENERATING', parameters: { $exists: true } }).cursor()) {
    const jobId = 'gen_' + campaign.id + (campaign.retryVersion ? '_' + campaign.retryVersion : '');
    const job = await generationQueue.getJob(jobId);
    if (!job) await generationQueue.add('generate-campaign', { campaignId: campaign.id, userId: String(campaign.userId), simulation: campaign.parameters.executionMode === 'simulation' }, { jobId });
    else if (await job.isFailed()) await progress(campaign, 'WORKER_FAILURE');
    else if (await job.isCompleted()) {
      const snapshot = await progress(campaign);
      if (snapshot.status === 'GENERATING') await job.retry('completed');
    }
  }
  for await (const post of Post.find({ executionVersion: 4, status: 'scheduled', userId: { $exists: true },
    $or: [{ queueJobId: null }, { scheduledAt: { $lte: new Date(Date.now() + 60000) } }] }).cursor()) {
    if (post.queueJobId && +post.scheduledAt > Date.now() && await publication.getJob(post.queueJobId)) continue;
    await registerPost(post).catch(() => console.warn('Registration deferred', post.id));
  }
}
if (role === 'scheduler') {
  const tick = () => {
    if (!current) current = reconcile().catch(() => console.error('Reconciliation failed')).finally(() => { current = null; });
  };
  tick();
  timer = setInterval(tick, 30000);
} else {
  if (!['publication','generation'].includes(role)) throw Error('Unknown role');
  connection = redis.duplicate({ maxRetriesPerRequest: null });
  const module = await import(role === 'generation' ? './generationWorker.js' : './publication.js');
  worker = module.start(connection);
  worker.on('error', () => console.error('Queue connection failure'));
  await worker.waitUntilReady();
}
const beat = () => redis.set('heartbeat:' + role, Date.now(), 'EX', 45).catch(() => {});
beat();
const heartbeat = setInterval(beat, 15000);
async function stop() {
  clearInterval(timer);
  clearInterval(heartbeat);
  await Promise.all([worker?.close(), current]);
  await Promise.all([publication.close(), generationQueue.close()]);
  await Promise.all([connection?.quit(), redis.quit(), mongoose.disconnect()]);
}
process.once('SIGTERM', stop);
process.once('SIGINT', stop);
