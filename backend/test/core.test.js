import test from 'node:test';
import assert from 'node:assert/strict';
import { campaignInput, plan } from '../src/services/plan.js';
import { validateText, submit } from '../src/services/outcome.js';
import Post from '../src/models/Post.js';

const input = campaignInput.parse({ accountId: 'a'.repeat(24), idempotencyKey: 'sample',
  postsPerDay: 4, startDate: '2027-03-14', startHour: 9, endHour: 17 });
test('four slots in local time across DST, collision and exclusion handling', () => {
  const slots = plan(input, 'America/New_York', [], 0);
  assert.equal(new Set(slots).size, 4);
  assert.equal(new Date(slots[0]).toISOString(), '2027-03-14T13:00:00.000Z');
  assert.equal(plan(input, 'America/New_York', slots, 0)[0] - slots[0], 900000);
  assert.throws(() => plan({ ...input, exclude: [7] }, 'UTC', [], 0));
  assert.throws(() => plan(input, 'UTC', [], Date.UTC(2028, 0, 1)));
});
test('schema rejects unsupported states; slot index is unique', async () => {
  const post = new Post({ accountId: input.accountId, type: 'tweet', content: 'Hello', scheduledAt: new Date(), status: 'posting' });
  assert.equal(post.executionStatus, 'SUBMITTING');
  await post.validate();
  post.status = 'success';
  await assert.rejects(post.validate());
  assert.ok(Post.schema.indexes().some(([keys, opts]) => keys.slotIndex && keys.campaignId && opts.unique));
});
test('text validation rejects empty, oversize, malformed threads', () => {
  for (const bad of ['', ' ', [], ['a', ''], 'x'.repeat(281), {}]) assert.equal(validateText(bad), false);
  assert.ok(validateText(['a','b']));
});
test('confirmation required, partial threads and transport loss are never retried', async () => {
  for (const send of [async () => Response.json({}), async () => { throw Error(); }]) {
    assert.equal((await submit(['hello'], send)).status, 'unknown_outcome');
  }
  const rejected = async () => new Response(null, { status: 401 });
  assert.equal((await submit(['hello'], rejected)).status, 'requires_reauth');
  const send = async (_, parent) => Response.json({ data: { id: parent ? '2' : '1' } });
  assert.deepEqual((await submit(['a','b'], send)).externalIds, ['1','2']);
  const partial = await submit(['a','b'], (text, parent) => parent ? rejected() : send(text));
  assert.equal(partial.status, 'unknown_outcome');
  assert.deepEqual(partial.externalIds, ['1']);
});

test('authenticated encryption rejects modified credentials', async () => {
  process.env.ENCRYPTION_KEY = 'isolated-test-key';
  const { encrypt, decrypt } = await import('../src/utils/encryption.js');
  const ciphertext = encrypt('fixture');
  assert.equal(decrypt(ciphertext), 'fixture');
  assert.equal(decrypt(ciphertext.slice(0, -2) + (ciphertext.endsWith('00') ? '01' : '00')), null);
});
