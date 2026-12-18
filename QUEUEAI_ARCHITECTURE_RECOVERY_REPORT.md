# QUEUEAI — ARCHITECTURE REGRESSION AUDIT & AWS DEPLOYMENT PLAN

**Audit Date:** 2026-12-18  
**Project Path:** `C:\Users\sv500\QueueAI`  
**Mode:** Read-Only Engineering Audit (No files, env vars, DBs, or queues modified during audit)

---

## 1. Executive Summary

QueueAI was originally built as a **Playwright-driven X/Twitter automation platform** with integrated AI generation, BullMQ scheduling (`tweetQueue`), session persistence (`sessionVault`), and real-time Socket.io monitoring. During the v4 production-hardening refactor, the core queue/worker architecture was significantly improved (`generation-v4`, `publication-v4`, campaign idempotency, distributed Redis locking, `UnrecoverableError` handling, and Gemini search grounding), **but the original Playwright browser execution and login engine was retired** (`backend/retired/src/services/playwrightService.js.txt`, `worker.js.txt`, `sessionVault.js.txt`, etc.) in favor of Official X OAuth 2.0 / Manual Handoff / Simulation mode.

Recently, a minimal Playwright adapter (`backend/src/services/playwrightService.js`, `TwitterAccount.sessionData`, `/api/accounts/connection/*`, and `publication.js` hook) was re-added for local browser login and posting. This report audits the full regression between the original and current architectures, evaluates AWS EC2 Playwright compatibility, and defines a **no-rewrite recovery and deployment plan** that preserves v4 queue reliability while restoring the intended user experience.

---

## 2. Original Architecture Diagram

```text
React UI (Vite)
   │
   ├──► Express API (server.js)
   │       ├── Auth (JWT)
   │       ├── Account Connection ──► playwrightService.createLoginSession() (Visible Chromium)
   │       │                              └──► sessionVault.js (MongoDB/Local Session Sync)
   │       └── Jobs / Posts ──────────► tweetQueue (BullMQ)
   │
   └──► Integrated Worker (worker.js) + Scheduler (scheduler.js) + Watchdog
           ├── Redis Lock (SET NX)
           ├── Gemini / Groq LLM
           └── playwrightService.browserPostTweet() (Chromium)
                   └──► Socket.io Live Console
```

---

## 3. Current Architecture Diagram (v4 + Restored Playwright Adapter)

```text
React Editorial UI (Vite :5173)
   │
   ├──► Express API (src/server.js :5000)
   │       ├── Auth (/api/auth/*)
   │       ├── Accounts (/api/accounts/*)
   │       │      ├── Simulation (/simulation) [when TEST_MODE=true]
   │       │      ├── OAuth 2.0 (/auth/url, /auth/callback)
   │       │      └── Playwright Login (/connection/start, /:id, /:id/cancel)
   │       ├── Campaigns (/api/campaigns/generate-and-schedule) ──► generation-v4 (BullMQ)
   │       └── Posts (/api/posts/:id/deploy) ─────────────────────► publication-v4 (BullMQ)
   │
   ├──► Generation Worker (src/worker/run.js generation -> generationWorker.js)
   │       ├── 4x Parallel Slot Generation (Gemini + Optional Grounding)
   │       ├── Campaign Idempotency + Drafts Persistence
   │       └── Enqueues canonical jobs into publication-v4
   │
   ├──► Publication Worker (src/worker/run.js publication -> publication.js)
   │       ├── Simulation Mode -> { status: 'simulated' }
   │       ├── Playwright Session (account.sessionData) -> playwrightService.browserPostTweet()
   │       ├── Official X API (PUBLICATION_MODE=official + OAuth) -> api.x.com/2/tweets
   │       └── Fallback -> { status: 'manual', errorCode: 'MANUAL_PUBLICATION_REQUIRED' }
   │
   └──► Scheduler Process (src/worker/run.js scheduler)
           └── Reconciles & dispatches due posts + Socket.io (post.updated, campaign.progress)
```

---

## 4. Complete Architectural Changes (Original vs Current)

| Area | Original (Retired) | Current (v4) | Status / Notes |
| :--- | :--- | :--- | :--- |
| **API & Workers** | Single `server.js` + `worker.js` | Split processes: `start`, `generation`, `worker`, `scheduler` (`dev:all` via `scripts/dev-all.mjs`) | **Preserved** (Better isolation) |
| **Queues** | `tweetQueue` (`retired/src/queue/tweetQueue.js.txt`) | `generation-v4` (`generationQueue.js`) + `publication-v4` (`execution.js`) | **Preserved** |
| **AI Generation** | Inline in `jobController.js` / `llmService.js` | Async `202` + `generationWorker.js` + `grounding.js` | **Preserved** |
| **Browser Engine** | `retired/src/services/playwrightService.js.txt` | Retired during v4; minimal `src/services/playwrightService.js` restored | **Needs Hardening** |
| **Session Sync** | `retired/src/services/sessionVault.js.txt` + `syncController.js.txt` | Removed; replaced by `TwitterAccount.sessionData` (`select: false`) | **Needs Migration/Security** |
| **Scheduler / Watchdog** | `retired/src/services/scheduler.js.txt`, `watchdogService.js.txt` | `src/worker/run.js scheduler` + `src/services/reconcile.js` | **Preserved** |
| **Account Connection** | `/api/accounts/connection/start` | Replaced by `/simulation` & `/auth/url`, then `/connection/start` restored | **Restored locally** |

---

## 5. Exact Reason Browser Execution Disappeared

1. During the v4 reliability refactor, `backend/src/worker/worker.js`, `playwrightService.js`, `sessionVault.js`, and `tweetQueue.js` were moved to `backend/retired/src/*.txt`.
2. `backend/src/worker/publication.js` was written to support only `simulation`, `official` (X API v2 `POST https://api.x.com/2/tweets`), or `manual` (`MANUAL_PUBLICATION_REQUIRED`).
3. `TwitterAccount.js` did not include `sessionData` or `authToken` fields in its Mongoose schema, so any Playwright session data was stripped on save.
4. `backend/.env` had `TEST_MODE=true`, forcing `execution.mode()` to `'simulation'` and causing `Settings.jsx` to call `POST /api/accounts/simulation` instead of browser login.

---

## 6. Original vs Current Authentication Workflow

- **A. QueueAI App Auth:** JWT (`POST /api/auth/register`, `/login`, `/logout`, `GET /api/auth/me`) — **Unchanged & Working**.
- **B. External X Account (OAuth 2.0):** `GET /api/accounts/auth/url` -> `twitterAuthService.js` -> X Developer Portal. Fails with `"Something went wrong"` if `TWITTER_CLIENT_ID` / `TWITTER_CALLBACK_URL` are not configured for the deployment domain.
- **C. Controlled Browser Auth (Playwright):** `POST /api/accounts/connection/start` -> `playwrightService.startBrowserLogin()` -> polls `GET /api/accounts/connection/:connectionId`. Launches visible Chromium (`headless: false`), waits for `auth_token` + `ct0`, saves `sessionData` to `TwitterAccount`.
- **D. Simulation Auth:** `POST /api/accounts/simulation` (active only when `TEST_MODE=true`).

---

## 7. Original vs Current Publication Workflow

- **Original:** `Post Now` / cron -> `tweetQueue` -> `worker.js` -> `playwrightService.browserPostTweet()` -> `[data-testid="toast"]`.
- **Current (`publication.js`):**
  1. Checks `account.isActive` & `!account.settings?.paused`.
  2. Checks `executionMode === 'simulation' || account.simulation` -> `simulated`.
  3. Checks `account.sessionData` -> calls `playwrightService.browserPostTweet()` (restored).
  4. Checks `executionMode === 'official' && PUBLICATION_MODE === 'official'` -> X API v2.
  5. Otherwise -> `manual` (`MANUAL_PUBLICATION_REQUIRED`) -> UI shows **Review on X** handoff button.

---

## 8. AWS EC2 Playwright Compatibility Audit

| Capability | Windows Local | AWS Ubuntu EC2 (22.04 / 24.04) | Notes |
| :--- | :---: | :---: | :--- |
| **Playwright Chromium** | ✅ | ✅ | Install deps via `npx playwright install --with-deps chromium` |
| **Headless Execution** | ✅ | ✅ | Required on EC2 unless X11/Xvfb is running |
| **Visible (`headless: false`)** | ✅ | ⚠️ | Crashes on EC2 without `xvfb` or Amazon DCV |
| **Where Browser Opens** | User's PC | **On EC2 server** | Remote users **cannot** see EC2's browser window |
| **24/7 Workers** | PC must stay on | ✅ (PM2) | `ecosystem.config.cjs` manages API + workers |

**Key Architectural Reality:**  
When deployed on AWS EC2, `headless: false` in `playwrightService.js` will crash (`Missing X server or $DISPLAY`) unless `headless: process.env.HEADLESS === 'true' || process.platform !== 'win32'` is used. Furthermore, remote hackathon judges cannot log into X via a browser launched on EC2. For a live EC2 demo:
- Pre-connect 1 real X account locally (persisted in MongoDB Atlas) for live headless posting, **OR**
- Provide 1-click Simulation/Demo mode for judges, **OR**
- Configure Official X OAuth 2.0 / Manual Handoff (`Review on X`).

---

## 9. Session Security & Migration Audit

- **Sensitive Fields:** `TwitterAccount.sessionData` and `authToken` are marked `select: false` in `TwitterAccount.js` (good), but `sessionData` is currently stored as plaintext JSON rather than encrypted via `utils/encryption.js` (`encrypt`/`decrypt` already exist in `TwitterAccount.js`!).
- **Retired Scripts Risk:** `backend/retired/src/utils/wipeData.js.txt` and `clearQueue.js.txt` are archived; keep them archived and never expose them via API.
- **Migration:** No destructive migration needed. Existing accounts without `sessionData` safely fall back to `manual` or `simulation`.

---

## 10. Feature Regression Matrix

| Feature | Original | Current | Severity | Fix / Status |
| :--- | :--- | :--- | :--- | :--- |
| **Register / Login** | JWT Auth | JWT Auth | ✅ OK | Working |
| **Connect Account (Playwright)** | Visible Chromium | Restored (`/connection/start`) | P0 | Working locally; needs `headless` env flag for EC2 |
| **AI Campaign Builder** | Sync/Slow | Async `202` + 4x parallel (`generation-v4`) | ✅ OK | Working (~7.4s for 4 posts) |
| **Posts Per Day Input** | Snapped to `1` | Fixed (`onBlur` fallback) | ✅ OK | Fixed in `GenerateContent.jsx` |
| **Generate 409 / Stuck Loader** | Stuck on error | Fixed (clears `active` & rotates `campKey`) | ✅ OK | Fixed in `GenerateContent.jsx` |
| **Post Now (Playwright)** | Auto-post | Restored via `account.sessionData` | P0 | Requires fresh login after schema update |
| **Manual Handoff (Review on X)** | N/A | Fallback when no `sessionData`/OAuth | ✅ OK | Working |
| **Simulation Mode** | N/A | `TEST_MODE=true` | ✅ OK | Working |
| **Live Execution Console** | Socket.io | Socket.io (`post.updated`, `campaign.progress`) | ✅ OK | Working |

---

## 11. Recommended Final Architecture

```text
QueueAI (React Editorial UI)
   │
   ├──► Express API (PM2: api)
   │       ├── Gemini AI (Research + 4x Parallel Generation)
   │       └── MongoDB Atlas (Campaigns, Posts, Encrypted Sessions)
   │
   └──► Redis / BullMQ (Upstash)
           ├── generation-v4 ──► generationWorker.js
           └── publication-v4 ─► publication.js (Execution Orchestrator)
                                    ├── SIMULATION (Demo/Judges)
                                    ├── PLAYWRIGHT (Local / EC2 Headless)
                                    └── MANUAL_HANDOFF (Review on X)
```

**Preserve:** `generation-v4`, `publication-v4`, campaign idempotency, distributed Redis locks, `UnrecoverableError`, Gemini grounding, AWS SDK, and the React Editorial UI.  
**Avoid:** Rolling back to `retired/src/worker/worker.js.txt` or making X API mandatory.

---

## 12. Minimal Implementation Plan (P0 / P1 / P2)

- **P0 (Before Local Acceptance):**
  1. Verify `playwrightService.js` uses `headless: process.env.HEADLESS === 'true' || process.platform !== 'win32'` for `browserPostTweet` so it works on both Windows (visible) and Linux (headless).
  2. Re-connect `@ankitvishw72131` via **Settings -> Authorize with X** so `sessionData` is persisted in MongoDB.
- **P1 (Before AWS Staging):**
  1. Encrypt `sessionData` at rest using `encrypt()` / `decrypt()` from `backend/src/utils/encryption.js`.
  2. Update `backend/ecosystem.config.cjs` to run `server.js`, `run.js generation`, `run.js publication`, and `run.js scheduler` under PM2.
  3. Enable a clean **Demo / Simulation** toggle for hackathon judges on the live URL without requiring `TEST_MODE=true` globally.
- **P2 (Post-Deployment):**
  1. Configure CloudWatch logs & S3 artifact storage if needed.

---

## 13. Exact Files Requiring Changes (For P0/P1)

- `backend/src/services/playwrightService.js` (dynamic `headless` flag for Linux/EC2)
- `backend/src/models/TwitterAccount.js` (optional `encrypt`/`decrypt` hooks on `sessionData`)
- `backend/ecosystem.config.cjs` (PM2 process definitions for `api`, `generation`, `publication`, `scheduler`)

---

## 14. Local Testing Checklist

- [ ] `cd backend; npm.cmd run dev:all` starts `start`, `generation`, `worker`, `scheduler` cleanly.
- [ ] `cd frontend; npm.cmd run dev` serves `http://localhost:5173`.
- [ ] **Settings -> Disconnect Account -> Authorize with X** opens Chromium, logs into X, and saves `sessionData`.
- [ ] **Composer -> Generate & Schedule** generates posts in <10s and updates Campaign Progress live.
- [ ] **Overview -> Post Now** launches Chromium, types content, clicks Post, and marks post `published`.

---

## 15. AWS Deployment Checklist

- **EC2:** Ubuntu 22.04/24.04 LTS (`t3.small` or `t3.medium` recommended for Chromium + Node.js).
- **Dependencies:** Node.js 22, PM2 (`npm i -g pm2`), NGINX + Certbot (HTTPS), `npx playwright install --with-deps chromium`.
- **Services:** MongoDB Atlas (IP whitelisted), Upstash Redis (`rediss://`), SSM Parameter Store / `.env` for secrets.
- **Health Check:** `GET /api/health` returning `200 OK`.

---

## 16. Migration & Rollback Plan

- **Migration:** Additive only (`sessionData` & `authToken` fields on `TwitterAccount`). Zero data loss.
- **Rollback:** Set `TEST_MODE=true` in `.env` to immediately revert to safe Simulation Mode, or `PUBLICATION_MODE=manual` for Manual Handoff.

---

## 17. Remaining Limitations

1. **Remote Browser Login:** Playwright login (`headless: false`) cannot display on a remote user's browser when hosted on EC2; live EC2 demos should use pre-connected accounts, OAuth 2.0, or Simulation/Demo mode.
2. **X Automation Policy:** Non-API browser scripting carries X account rate-limit/suspension risk; keep posting frequencies conservative and preserve Manual Handoff (`Review on X`) as a safe fallback.
3. **Gemini Free Tier:** `GEMINI_429` occurs under heavy burst load; `gemini-3.1-flash-lite` mitigates this, but a paid/higher-quota key is recommended for public hackathon traffic.
