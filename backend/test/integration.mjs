// No external services: private temporary MongoDB, loopback Redis and simulation-only workers.
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { resolve, join } from 'node:path';
import { createServer } from 'node:net';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { randomUUID } from 'node:crypto';
import { io } from '../../frontend/node_modules/socket.io-client/build/esm/index.js';
import Redis from 'ioredis';
import { Queue } from 'bullmq';
import mongoose from 'mongoose';

const require = createRequire(import.meta.url);
const { MongoMemoryServer } = require(process.env.MONGO_FIXTURE || 'mongodb-memory-server-core');
async function port() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const value = server.address().port;
  server.close();
  return value;
}
const cwd = mkdtempSync(join(tmpdir(), 'queueai-test-'));
const redisPort = await port();
const httpPort = await port();
const url = 'http://127.0.0.1:' + httpPort;
const mongo = await MongoMemoryServer.create();
const env = {
  ...process.env, CLIENT_URL: url, QUEUEAI_CLOUDWATCH: 'false', QUEUEAI_RECEIPT_BUCKET: '', QUEUEAI_SSM_PARAMETER: '', GEMINI_GROUNDING: 'false', NODE_ENV: 'test', PORT: String(httpPort), MONGO_URI: mongo.getUri('queueai_test'),
  REDIS_URL: 'redis://127.0.0.1:' + redisPort, TEST_MODE: 'true', DEMO_GENERATION: 'true',
  PUBLICATION_MODE: 'manual', JWT_SECRET: randomUUID(), ENCRYPTION_KEY: randomUUID(),
  TWITTER_MOCK_MODE: 'true', USE_PLAYWRIGHT: 'false', GEMINI_API_KEY: '', EMAIL_USER: '', EMAIL_PASS: ''
};
const children = [];
function start(command, ...args) {
  const child = spawn(command, args, { cwd, env, windowsHide: true, stdio: ['ignore','ignore','inherit'] });
  children.push(child);
  child.on('error', console.error);
  return child;
}
const run = (file, ...args) => start(process.execPath, resolve('src', file), ...args);
async function until(fn) {
  for (let i = 0; i < 180; i++) {
    const value = await fn();
    if (value) return value;
    await sleep(250);
  }
  throw Error('Timed out: ' + fn);
}
async function call(path, token, body, method = body ? 'POST' : 'GET') {
  const r = await fetch(url + '/api' + path, {
    method, headers: { 'content-type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: JSON.stringify(body), signal: AbortSignal.timeout(5000)
  });
  const data = await r.json();
  return { ...data, http: r.status };
}
let redis, queue, socket, invalid;
try {
  start(process.env.REDIS_SERVER || 'redis-server', '--bind','127.0.0.1','--port',String(redisPort),'--save','','--appendonly','no');
  redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: 2 });
  redis.on('error', () => {});
  await until(() => redis.status === 'ready');
  await mongoose.connect(env.MONGO_URI, { autoIndex: false, autoCreate: false });
  queue = new Queue('publication-v4', { connection: redis });
  const { validateIndexes } = await import('../src/services/indexes.js');
  const legacyCollection = mongoose.connection.collection('posts');
  const duplicate = { campaignId: 'preflight', slotIndex: 0 };
  const fixture = await legacyCollection.insertMany([{ ...duplicate }, { ...duplicate }]);
  await assert.rejects(validateIndexes(false), /Duplicate keys/);
  await legacyCollection.deleteMany({ _id: { $in: Object.values(fixture.insertedIds) } });
  console.log('PASS migration rejects duplicate slots before index creation');
  run('server.js');
  const generator = run('worker/run.js', 'generation');
  for (const role of ['publication','scheduler']) run('worker/run.js', role);
  await until(async () => (await fetch(url + '/health').catch(() => null))?.ok);
  console.log('PASS API readiness + three process heartbeats');
  const register = name => call('/auth/register', null, { name, email: name + '@example.org', password: randomUUID() });
  const { token, user } = await register('Alice');
  const other = (await register('Other')).token;
  assert.ok(token && other);
  assert.equal((await call('/posts')).http, 401);
  invalid = io(url, { auth: { token: 'invalid' }, reconnection: false });
  await once(invalid, 'connect_error', { signal: AbortSignal.timeout(5000) });
  socket = io(url, { auth: { token } });
  await once(socket, 'connect', { signal: AbortSignal.timeout(5000) });
  const events = new Set();
  socket.on('post.generated', e => events.add(e.postId));
  const accountId = (await call('/accounts/simulation', token, {})).account._id;
  const input = { accountId, niche: 'Cricket', postsPerDay: 4, idempotencyKey: randomUUID(),
    startDate: new Date(Date.now() + 86400000).toISOString().slice(0,10) };
  const generate = t => call('/campaigns/generate-and-schedule', t, input);
  assert.equal((await generate(other)).http, 404);
  const started = Date.now();
  const [a,b] = await Promise.all([generate(token), generate(token)]);
  assert.ok(a.campaignId && a.campaignId === b.campaignId);
  const status = () => call('/campaigns/' + a.campaignId, token);
  await until(async () => (await status()).campaign.status === 'SCHEDULED');
  const { posts } = await status();
  assert.equal(posts.length, 4);
  const counts = (await status()).campaign;
  assert.deepEqual([counts.generatedCount, counts.savedCount, counts.queuedCount, counts.failedCount], [4,4,4,0]);
  assert.equal(new Set(posts.map(p => p.slotIndex)).size, 4);
  assert.equal(await queue.getDelayedCount(), 4);
  await until(() => events.size === 4);
  console.log('PASS duplicate campaign, ownership, four events/posts/jobs; simulation ms:', Date.now() - started);
  const legacy = new Queue('publication-v3', { connection: redis });
  await legacy.add('publish', { postId: posts[0]._id, accountId, userId: user.id }, { jobId: 'post_' + posts[0]._id });
  await sleep(200);
  assert.equal(await legacy.getWaitingCount(), 1);
  await legacy.close();
  console.log('PASS retired queue has no consumer');
  const path = '/posts/' + posts[0]._id + '/deploy';
  assert.equal((await call(path, other, {})).http, 409);
  const results = await Promise.all([call(path, token, {}), call(path, token, {})]);
  assert.ok(results.some(r => r.http === 202));
  await until(async () => (await status()).posts[0].status === 'simulated');
  assert.equal((await status()).posts[0].attemptCount, 1);
  assert.equal(await queue.getDelayedCount(), 3);
  assert.equal((await call('/posts/' + posts[1]._id, token, undefined, 'DELETE')).http, 200);
  assert.equal(await queue.getDelayedCount(), 2);
  const time = new Date(Date.now()+3600000).toISOString();
  assert.equal((await call('/jobs/' + posts[2]._id, token, { scheduledTime: time }, 'PUT')).http, 202);
  assert.equal((await status()).posts[2].scheduledAt, time);
  const thread = { accountId, content: ['Fixture one','Fixture two'], mediaName: 'example.png', idempotencyKey: randomUUID() };
  const first = await call('/jobs/generate-thread', token, thread);
  const second = await call('/jobs/generate-thread', token, thread);
  assert.equal(first.http, 202);
  assert.equal(first.post._id, second.post._id);
  await until(async () => (await call('/posts', token)).posts.some(p => p._id === first.post._id && p.status === 'manual'));
  assert.equal((await call('/jobs/generate-thread', token, { ...thread, mediaRequired: true })).http, 422);
  console.log('PASS draft replay and required media handoff');
  if (process.env.UI_FIXTURE) {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => {
        if (response.url().includes('/api/') && response.status() >= 400) errors.push(response.status() + ' ' + response.url());
      });
      await page.addInitScript(({ user, token }) => {
        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('token', token);
      }, { user, token });
      await page.route('**/*', route => {
        const request = new URL(route.request().url());
        if (request.origin !== url) return route.abort();
        if (/^\/(api|socket\.io)\//.test(request.pathname)) return route.continue();
        const asset = request.pathname.startsWith('/assets/') ? request.pathname.slice(1) : 'index.html';
        return route.fulfill({ path: join(process.env.UI_FIXTURE, asset) }).catch(() => {
          errors.push('Missing asset ' + asset);
          return route.abort().catch(() => {});
        });
      });
      for (const path of ['/','/generate','/schedule','/audit','/analytics','/intelligence','/automation','/settings','/pricing']) {
        await page.goto(url + path);
        await page.locator('main').waitFor({ timeout: 8000 });
        await page.waitForTimeout(350);
        const text = await page.locator('main').innerText();
        assert.ok(text.length > 10 && !/Something went wrong/i.test(text), path + ' failed');
      }
      await page.goto(url + '/audit');
      await page.getByRole('button', { name: 'Review on X' }).first().click({ timeout: 6000 });
      const dialog = page.getByRole('dialog', { name: 'Publication review' });
      const review = await dialog.innerText();
      assert.ok(['Fixture one','Fixture two','example.png'].every(text => review.includes(text)));
      assert.equal(await dialog.getByRole('link').count(), 0);
      await dialog.getByRole('checkbox').check();
      assert.equal(new URL(await dialog.getByRole('link').getAttribute('href')).searchParams.get('text'), thread.content[0]);
      console.log('PASS Chromium manual media gate and both thread parts');
      assert.deepEqual(errors, []);
      console.log('PASS nine authenticated production UI routes');
    } finally { await browser.close(); }
  }
  const collection = mongoose.connection.collection('posts');
  // Recreate the durable state after a generation process exited between slots.
  const campaignDb = mongoose.connection.collection('campaigns');
  const original = await campaignDb.findOne({ _id: new mongoose.Types.ObjectId(a.campaignId) });
  const interrupted = { ...original, _id: new mongoose.Types.ObjectId(), idempotencyKey: randomUUID(),
    status: 'GENERATING', generatedCount: 1, queuedCount: 0 };
  interrupted.reservedSlots = original.reservedSlots.map(t => t + 86400000);
  interrupted.parameters.slots = interrupted.reservedSlots;
  interrupted.savedCount = 1;
  interrupted.drafts = { 1: 'Generated before restart' };
  const exited = once(generator, 'exit');
  generator.kill();
  await exited;
  await campaignDb.insertOne(interrupted);
  const initial = { executionVersion: 4, accountId: original.accountId, userId: original.userId, type: 'tweet', executionMode: 'simulation',
    campaignId: String(interrupted._id), content: 'Existing fixture', slotIndex: 0, scheduledAt: new Date(interrupted.reservedSlots[0]), status: 'scheduled' };
  await collection.insertOne(initial);
  run('worker/run.js', 'generation');
  const simultaneous = await Promise.all([1,2].map(() => call('/campaigns/generate-and-schedule', token,
    { ...input, idempotencyKey: randomUUID() })));
  assert.ok(simultaneous.every(item => item.http === 202), JSON.stringify(simultaneous));
  const campaigns = await campaignDb.find({ accountId: original.accountId }).toArray();
  const reserved = campaigns.flatMap(c => c.reservedSlots);
  assert.equal(reserved.length, 16);
  assert.equal(new Set(reserved).size, 16);
  console.log('PASS concurrent reservations, generation worker restart');
  const request = { accountId, tweet: 'Idempotent', scheduledTime: time, idempotencyKey: randomUUID() };
  const repeats = await Promise.all([1,2].map(() => call('/jobs/schedule', token, request)));
  assert.ok(repeats[0].post?._id && repeats[0].post._id === repeats[1].post._id);
  assert.equal((await call('/jobs/schedule', token, { ...request, tweet: 'changed' })).http, 409);
  console.log('PASS manual duplicate and conflict');
  const manual = await call('/jobs/schedule', token, { accountId, tweet: 'Local test', scheduledTime: time });
  assert.equal(manual.http, 202);
  await queue.remove('post_' + manual.post._id);
  await collection.updateOne({ _id: new mongoose.Types.ObjectId(manual.post._id) }, { $unset: { queueJobId: 1 } });
  const foreign = await call('/analytics?accountId=' + accountId, other);
  assert.equal(foreign.http, 404);
  await collection.updateOne({ _id: new mongoose.Types.ObjectId(posts[3]._id) }, { $set: { status: 'posting', claim: 'interrupted', updatedAt: new Date(0) } });
  await until(async () => (await status()).posts[3].status === 'unknown_outcome');
  assert.equal((await call('/posts/' + posts[3]._id + '/retry', token, {})).http, 409);
  await until(async () => (await campaignDb.findOne({ _id: interrupted._id })).status === 'SCHEDULED');
  const resumed = await collection.find({ campaignId: String(interrupted._id) }).toArray();
  assert.equal(resumed.length, 4);
  assert.equal(resumed.find(p => p.slotIndex === 1).content, 'Generated before restart');
  assert.equal(resumed.find(p => p.slotIndex === 0).content, 'Existing fixture');
  assert.ok(await queue.getJob('post_' + manual.post._id));
  const retryId = String(interrupted._id);
  await campaignDb.updateOne({ _id: interrupted._id }, { $set: { status: 'FAILED' } });
  const resume = '/campaigns/' + retryId + '/resume';
  assert.equal((await call(resume, other, {})).http, 409);
  assert.equal((await call(resume, token, {})).http, 202);
  await until(async () => (await campaignDb.findOne({ _id: interrupted._id })).status === 'SCHEDULED');
  assert.equal(await collection.countDocuments({ campaignId: retryId }), 4);
  console.log('PASS explicit retry without duplicate posts');
  console.log('PASS missing slot recovery and lost queue registration');
  const lockKey = 'publish-lock:' + accountId;
  await redis.set(lockKey, 'another-worker', 'EX', 15);
  await call('/posts/' + manual.post._id + '/deploy', token, {});
  await sleep(500);
  assert.equal(await redis.get(lockKey), 'another-worker');
  await redis.del(lockKey);
  await until(async () => (await collection.findOne({ _id: new mongoose.Types.ObjectId(manual.post._id) })).status === 'simulated');
  console.log('PASS foreign lock retained, delayed work resumed');
  console.log('PASS double deploy, cancel, edit, interrupted submission and retry refusal');
} finally {
  socket?.disconnect();
  invalid?.disconnect();
  await queue?.close();
  redis?.disconnect();
  for (const child of children.reverse()) if (child.exitCode === null) child.kill();
  await mongoose.disconnect();
  await mongo.stop();
}
