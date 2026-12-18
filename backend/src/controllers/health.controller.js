import mongoose from 'mongoose';
import { redisConnection } from '../config/redis.js';
import { publication, mode } from '../services/execution.js';
import { generationQueue } from '../queue/generationQueue.js';

export async function checkHealth(req, res) {
  const mongodb = mongoose.connection.readyState === 1;
  const roles = ['generation','publication','scheduler'];
  const base = { mongodb, mode: mode(), timestamp: new Date() };
  try {
    if (redisConnection.status !== 'ready') throw Error();
    const [beats, generation, publishing] = await Promise.race([
      Promise.all([redisConnection.mget(...roles.map(role => 'heartbeat:' + role)),
        generationQueue.getJobCounts(), publication.getJobCounts()]),
      new Promise((_, reject) => setTimeout(reject, 2500).unref())
    ]);
    const workers = Object.fromEntries(roles.map((role,i) => [role, beats[i] ? new Date(Number(beats[i])) : null]));
    const ready = mongodb && beats.every(Boolean);
    res.status(ready ? 200 : 503).json({ ...base, redis: true, ready, workers, generation, publishing });
  } catch { res.status(503).json({ ...base, redis: false, ready: false }); }
}
