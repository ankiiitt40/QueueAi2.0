> **QueueAI v3:** Start with [current setup, migration and tests](REPAIR.md). Older instructions below are historical; do not start legacy workers or scripts.

# 🚀 QueueAI Backend - Neural Engine Core

QueueAI is a state-of-the-art AI-driven Twitter automation platform. This backend core manages the neural scheduling, multi-tenant authentication, and background worker processes for high-performance tweet generation and deployment.

---

## 🏗️ System Architecture & Flow

The system operates on a **Producer-Consumer Architecture** using Node.js, BullMQ, and Redis:

1.  **Identity Uplink:** Users authenticate via JWT.
2.  **Neural Handshake:** Twitter accounts are linked using OAuth 2.0 PKCE with State Injection.
3.  **The Scheduler:** A cron-based "Neural Watcher" calculates optimal posting slots based on user niche.
4.  **The Queue:** Tasks are pushed into **BullMQ (Redis)** to ensure reliable execution.
5.  **The Worker:** A background process picks up jobs, calls **Gemini/Groq LLMs**, and deploys tweets via **Playwright/Twitter API**.

---

## 📂 Folder Structure

```text
/src
  /config         # System-wide environment & DB configurations
  /controllers    # Request handlers (Business Logic)
  /cron           # Scheduled tasks (Trend analysis & Slot generation)
  /middleware     # Auth, Error handling & Validation layers
  /models         # MongoDB Schemas (User, TwitterAccount, Job)
  /routes         # API Endpoint definitions
  /services       # Core logic (AI, Twitter, Playwright, Sockets)
  /utils          # Helpers (Metrics, AppError, Logger)
  /worker         # Background job consumers (Neural Processing)
```

### 📄 Key Files Explanation

- **`server.js`**: Entry point. Initializes Express, Socket.io, and DB connections.
- **`services/twitterAuthService.js`**: Handles the secure Twitter OAuth 2.0 handshake.
- **`services/agentService.js`**: The AI "Brain" that interfaces with Gemini/Groq.
- **`services/playwrightService.js`**: Headless browser automation for advanced account linking.
- **`services/scheduler.js`**: Manages the automated timeline and posting slots.
- **`worker/worker.js`**: The heavy lifter that processes the tweet queue 24/7.

---

## 🛠️ Technology Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express.js
- **Database:** MongoDB (Mongoose)
- **Queueing:** BullMQ + ioredis (Upstash)
- **AI Models:** Google Gemini Pro & Groq (Llama 3)
- **Automation:** Playwright (Stealth Mode)
- **Real-time:** Socket.io

---

## 🚀 Setup & Deployment

### Environment Variables
Required keys in `.env`:
- `MONGO_URI`: MongoDB Atlas connection string.
- `REDIS_URL`: Redis connection string (Upstash).
- `JWT_SECRET`: Secure key for session management.
- `TWITTER_CLIENT_ID`: X Developer Portal Client ID.
- `TWITTER_CLIENT_SECRET`: X Developer Portal Client Secret.
- `TWITTER_CALLBACK_URL`: `https://your-app.vercel.app/callback/twitter`

### Deployment (Render/Docker)
This project is optimized for **Docker**.
1. Use `Dockerfile` provided in the root.
2. Set Runtime to **Docker** on Render.
3. Expose Port **5000**.

---

## 🛡️ Security
- **Encryption:** All Twitter tokens are encrypted at rest using `AES-256-GCM`.
- **Validation:** Strict input validation using `Zod` schemas.
- **Rate Limiting:** DDoS protection via `express-rate-limit`.

---
© 2026 QueueAI Engineering. All rights reserved.
