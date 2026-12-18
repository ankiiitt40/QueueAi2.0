import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSecrets, telemetry } from '../src/services/aws.js';
import { citations, research } from '../src/services/grounding.js';
import { counters } from '../src/services/progress.js';

test('failed registration never counts as queued', () => {
  const posts = [{ content: 'saved', slotIndex: 0, status: 'scheduled' },
    { content: 'registered', slotIndex: 1, registeredAt: new Date(), status: 'scheduled' }];
  assert.deepEqual(counters(posts, 4, true), { generatedCount: 2, savedCount: 2, queuedCount: 1, failedCount: 3 });
  assert.equal(counters(posts, 4).failedCount, 0);
  assert.deepEqual(counters(posts, 4, false, { 2: 'Validated draft' }),
    { generatedCount: 3, savedCount: 2, queuedCount: 1, failedCount: 0 });
});

test('grounding accepts linked claim spans only; unsafe links and unrelated claims dropped', () => {
  const claim = 'Match took place on Sunday.';
  const candidate = { content: { parts: [{ text: claim }] }, groundingMetadata: {
    groundingChunks: [{ web: { uri: 'https://example.org/result' } }, { web: { uri: 'javascript:bad' } }],
    groundingSupports: [{ segment: { text: claim }, groundingChunkIndices: [0,1,2] },
      { segment: { text: 'Unrelated' }, groundingChunkIndices: [0] }]
  } };
  assert.deepEqual(citations(candidate), [{ claim, sources: [{ title: 'example.org', url: 'https://example.org/result' }] }]);
});
test('Gemini search outage falls back to evergreen without another provider', async t => {
  process.env.GEMINI_GROUNDING = 'true';
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    assert.ok(url.startsWith('https://generativelanguage.googleapis.com/'));
    assert.deepEqual(JSON.parse(request.body).tools, [{ google_search: {} }]);
    return new Response(null, { status: 503 });
  });
  const context = await research({ niche: 'Music', executionMode: 'manual' });
  assert.equal(globalThis.fetch.mock.callCount(), 1);
  assert.equal(context.kind, 'evergreen');
  assert.deepEqual(context.evidence, []);
});
test('AWS clients: opt-in only, allowlisted secure parameters and sanitized encrypted receipts', async () => {
  const calls = [];
  const mock = { send: async cmd => {
    calls.push(cmd.input);
    return { Parameter: { Type: 'SecureString', Value: JSON.stringify({ JWT_SECRET: 'fixture', PUBLICATION_MODE: 'official' }) } };
  } };
  const env = { QUEUEAI_SSM_PARAMETER: '/test' };
  await loadSecrets(env, mock);
  assert.equal(env.JWT_SECRET, 'fixture');
  assert.equal(env.PUBLICATION_MODE, undefined);
  assert.equal(calls[0].WithDecryption, true);
  const event = { postId: 'id', status: 'simulated', elapsedMs: 20, attempt: 1, token: 'sensitive' };
  await telemetry(event, {}, { s3: mock, cloud: mock });
  assert.equal(calls.length, 1);
  await telemetry(event, { QUEUEAI_RECEIPT_BUCKET: 'fixture', QUEUEAI_CLOUDWATCH: 'true' }, { s3: mock, cloud: mock });
  assert.equal(calls[1].ServerSideEncryption, 'AES256');
  assert.equal(calls[2].Namespace, 'QueueAI');
  assert.ok(!JSON.stringify(calls).includes('sensitive'));
});

test('OAuth lifecycle: rotate, distinguish invalid grants and temporary outages', async t => {
  Object.assign(process.env, { NODE_ENV: 'test', REDIS_URL: 'redis://127.0.0.1:1', MONGO_URI: 'mongodb://127.0.0.1:1/test',
    JWT_SECRET: 'fixture', ENCRYPTION_KEY: 'fixture', TWITTER_CLIENT_ID: 'fixture', TWITTER_CLIENT_SECRET: 'fixture' });
  const { redisConnection } = await import('../src/config/redis.js');
  redisConnection.disconnect();
  const { refreshAccessToken } = await import('../src/services/twitterAuthService.js');
  const { default: Account } = await import('../src/models/TwitterAccount.js');
  const updates = [];
  t.mock.method(Account, 'updateOne', async (_, change) => { updates.push(change); return { modifiedCount: 1 }; });
  t.mock.method(Account, 'findOneAndUpdate', async (_, change) => { updates.push(change); return { updatedAt: new Date() }; });
  const account = { accessToken: 'old', refreshToken: 'rotate', expiresAt: new Date(0) };
  let response = Response.json({ access_token: 'new', refresh_token: 'next', expires_in: 7200 });
  t.mock.method(globalThis, 'fetch', async () => response);
  assert.equal(await refreshAccessToken(account), 'new');
  assert.equal(updates[0].refreshToken, 'next');
  response = Response.json({}, { status: 503 });
  await assert.rejects(refreshAccessToken(account), /REFRESH_UNAVAILABLE/);
  assert.equal(updates.length, 1);
  response = Response.json({ error: 'invalid_grant' }, { status: 400 });
  assert.equal(await refreshAccessToken(account), null);
  assert.equal(updates[1].needsReconnect, true);
});
