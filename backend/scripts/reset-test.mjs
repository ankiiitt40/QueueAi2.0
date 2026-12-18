import 'dotenv/config';
import mongoose from 'mongoose';
import { config } from '../src/config/env.js';

const [userId, flag] = process.argv.slice(2);
if (!/^[a-f0-9]{24}$/.test(userId) || process.env.NODE_ENV !== 'test' || process.env.TEST_MODE !== 'true' ||
    !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/queueai_test$/.test(config.mongoUri) ||
    !/^redis:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(config.redisUrl)) {
  throw Error('Requires an explicit user ID and isolated local queueai_test database and Redis');
}
const apply = flag === '--confirm=' + userId;
if (flag && !apply) throw Error('Confirmation does not match user');
const { redisConnection: redis } = await import('../src/config/redis.js');
const { publication } = await import('../src/services/execution.js');
const { generationQueue } = await import('../src/queue/generationQueue.js');
try {
  await mongoose.connect(config.mongoUri);
  const db = mongoose.connection.db;
  const owner = new mongoose.Types.ObjectId(userId);
  const posts = await db.collection('posts').find({ userId: owner, executionMode: 'simulation' }).project({ _id: 1, status: 1 }).toArray();
  const campaigns = await db.collection('campaigns').find({ userId: owner, 'parameters.executionMode': 'simulation' }).project({ _id: 1 }).toArray();
  const jobs = [];
  for (const queue of [publication, generationQueue]) {
    for (const job of await queue.getJobs(['active','waiting','delayed','failed','completed','paused','prioritized'])) {
      const parent = queue === publication ? posts : campaigns;
      const id = job.data.postId || job.data.campaignId;
      if (parent.some(p => String(p._id) === id) || (job.data.userId === userId && job.data.simulation === true)) jobs.push(job);
    }
  }
  console.log(JSON.stringify({ apply, userId, posts, campaigns, jobs: jobs.map(job => [job.queueName, job.id]) }, null, 2));
  if (apply) {
    const beats = await redis.mget('heartbeat:api','heartbeat:generation','heartbeat:publication','heartbeat:scheduler');
    if (beats.some(Boolean) || posts.some(p => ['processing','posting'].includes(p.status)) ||
        (await Promise.all(jobs.map(job => job.isActive()))).some(Boolean)) throw Error('Stop all test processes and wait for heartbeats to expire; resolve active claims first');
    for (const job of jobs) await job.remove();
    for (const [name, records] of [['posts', posts], ['campaigns', campaigns]]) {
      await db.collection(name).deleteMany({ userId: owner, _id: { $in: records.map(record => record._id) } });
    }
  }
} finally {
  await Promise.all([publication.close(), generationQueue.close()]);
  await Promise.all([redis.quit(), mongoose.disconnect()]);
}
