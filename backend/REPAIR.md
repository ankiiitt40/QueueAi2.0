# QueueAI v3 - regression review

## Verified locally, not a production certification

- PASS: npm run lint and npm run build in frontend. Last production build: 2.00 s with VITE_API_BASE_URL=/api.
- PASS: npm test in backend: 11/11, 2.53 s. Includes controlled offline Chromium textarea and contenteditable, disabled submit, timeout, crash, thread/media, evidence handling, scheduling, encrypted tokens, count failure, mocked OAuth rotation, Gemini source parsing/fallback and AWS SDK command tests.
- PASS: node test/integration.mjs with an ephemeral MongoDB 7.0.24, dedicated Redis 8.12.2 and UI_FIXTURE pointing to frontend/dist. API plus three process heartbeats. Duplicate index preflight refusal, authentication, ownership, four slots/posts/jobs/events, duplicate requests, old queue isolation, required media warning and two thread parts in Chromium, nine authenticated routes, parallel reservation (16 distinct timestamps across four campaigns), generation process replacement with a seeded partial campaign, explicit retry, lost registration recovery, foreign lock, cancellation, reschedule and unknown outcome refusal. 401/404/409/422 in test logs are expected.
- Four simulated posts including HTTP polling: 356 ms last run vs 338 ms in the earlier review. Single observations, not a speedup claim. Earlier frontend build 1.75 s was a different snapshot. Two concurrent Gemini requests per active campaign, at most two active campaigns per generation worker. No live AI latency measurement.
- NOT VERIFIED: live Gemini search relevance/quota, live X authorization, reconciliation and publication, AWS delivery, production migration, multi-host failover, payment and email. No real account or production data modified. No AWS resources provisioned. Local checks do not establish credit balance or cover all possible races.

## Data and rollout

A partial unique MongoDB multikey index on accountId + reservedSlots commits a campaign's timestamps together. Conflicting campaigns re-plan. Busy timestamps and requested spacing are considered; minimum spacing across distinct concurrent writes is not a database constraint. Manual scheduling uses its own user/key unique index. Replays must keep the original payload. Without a key an identical payload deduplicates indefinitely; supply a fresh key for intentional repeats. Saved drafts preserve their key.

Generation checkpoints validated drafts before Post upsert. Generated means distinct validated slots; saved counts Post records; queued counts records with successful registration receipts, not instantaneous Redis depth. Failed includes terminal missing/unregistered slots and failed executions. Queued history can overlap later failures. Resume uses a new generation job version and reuses existing work. Cancelled or rescheduled campaigns can conservatively reserve their original slots until those times pass. Manual publication never counts as verified.

Stop all older worker processes before upgrading. Do not drain, flush or replay old queues. Back up MongoDB and run npm run check:indexes with a read-only staging copy first. Conflicts stop startup; no automatic deletion. API and workers check indexes then create missing ones. Only generation-v4 and publication-v4 consumers are used. Older records without version 4 need separate review; no automatic migration. The retired folder contains text-only history, not supported commands.

## Run locally

Node 22.14+, MongoDB and Redis. Run npm ci in each project. For a new installation copy .env.example to .env in backend, supply separate strong JWT_SECRET and ENCRYPTION_KEY, and use isolated databases. Set frontend VITE_API_BASE_URL=http://localhost:5000/api. Run each in its own terminal:

    cd backend
    npm start
    npm run generation
    npm run worker
    npm run scheduler

    cd frontend
    npm run dev

Check /health (503 until workers ready), /live and /api/health. TEST_MODE=true and DEMO_GENERATION=true enable simulated account creation in Settings and fixture generation. Without simulation, PUBLICATION_MODE=manual is safe by default. Official publishing requires explicit official mode, OAuth credentials, matching redirect URL and write permission. Unknown submissions cannot be retried; use Verify IDs for an authenticated X lookup. The lookup conservatively requires exact author, text, thread order and dates; link rewriting can require further manual investigation. Files stay on-device: only the required filename is retained, and manual attachment is mandatory.

GEMINI_GROUNDING=true enables one shared Gemini Google Search research pass for non-simulated campaigns. Only cited spans with HTTPS sources are stored. Sources and timestamps are available for review. Grounded output is manual-only because citations are not independent fact verification. Search failure falls back to evergreen. See https://ai.google.dev/gemini-api/docs/google-search for provider terms and display requirements before public rollout.

## Optional AWS configuration

No credentials in browser code. Use the EC2 instance role; adapt aws-policy.example.json for existing resources only. Set AWS_REGION and optionally QUEUEAI_SSM_PARAMETER to a SecureString JSON object with backend secret keys (see src/services/aws.js). Customer-managed KMS keys may require narrowly scoped kms:Decrypt. npm scripts, PM2 and Docker preload SSM before config; failure stops startup. Set QUEUEAI_RECEIPT_BUCKET only for an existing private bucket and QUEUEAI_CLOUDWATCH=true only when authorized. S3 receives encrypted sanitized JSON execution receipts, not media, text or OAuth credentials. CloudWatch receives duration and outcome counts in QueueAI. Best-effort delivery is not a durable audit log; no alarms or resources are created. These features are off by default and may incur charges.

Ubuntu staging: install Node 22, NGINX and TLS. Set HTTPS CLIENT_URL, rediss:// for remote Redis, configure existing secrets and check indexes. Build frontend with VITE_API_BASE_URL=/api npm run build and serve dist under /var/www/queueai. Adapt nginx.conf.example and run nginx -t before reload. From backend run npx pm2 start ecosystem.config.cjs then npx pm2 save. Verify /health and a simulation before considering live mode.

## Repeat checks

Run npx playwright install chromium then npm test in backend. For full isolation provide REDIS_SERVER (an absolute redis-server path, or use PATH) and UI_FIXTURE (absolute frontend/dist built with /api) then npm run test:integration. MongoDB Memory Server may download a binary. Reset preview only: NODE_ENV=test, TEST_MODE=true, local queueai_test and dedicated Redis, node scripts/reset-test.mjs USER_ID; apply only after stopping test processes by adding --confirm=USER_ID.
