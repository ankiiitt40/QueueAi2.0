import { chromium } from 'playwright';
import { randomUUID } from 'crypto';
import TwitterAccount from '../models/TwitterAccount.js';
import logger from '../utils/logger.js';

const sessions = new Map();
let activeBrowsers = 0;

const isHeadless = () => {
  if (process.env.BROWSER_HEADLESS === 'true') return true;
  if (process.env.BROWSER_HEADLESS === 'false') return false;
  return process.platform !== 'win32' && !process.env.DISPLAY;
};

const getTimeout = () => Math.max(5000, Number(process.env.BROWSER_TIMEOUT_MS) || 30000);
const getMaxConcurrency = () => Math.max(1, Number(process.env.BROWSER_MAX_CONCURRENCY) || 2);

async function acquireSlot() {
  if (activeBrowsers >= getMaxConcurrency()) {
    throw new Error('BROWSER_CONCURRENCY_LIMIT_REACHED');
  }
  activeBrowsers += 1;
}

function releaseSlot() {
  activeBrowsers = Math.max(0, activeBrowsers - 1);
}

export async function startBrowserLogin(userId, username, niche = 'Technology') {
  const connectionId = randomUUID();
  const cleanUser = (username || '').replace(/^@/, '').trim();
  const session = {
    id: connectionId,
    status: 'INITIALIZING',
    account: null,
    error: null,
    browser: null,
    cancelled: false,
  };
  sessions.set(connectionId, session);

  (async () => {
    let browser;
    try {
      await acquireSlot();
      session.status = 'BROWSER_LAUNCHING';
      browser = await chromium.launch({ headless: isHeadless(), ...(process.platform === 'win32' ? { channel: 'chrome' } : {}) });
      session.browser = browser;
      session.status = 'WAITING_FOR_USER';

      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      await page.goto('https://x.com/i/flow/login', { waitUntil: 'domcontentloaded', timeout: getTimeout() });

      const deadline = Date.now() + 5 * 60 * 1000;
      let authToken = null;
      while (Date.now() < deadline && !session.cancelled) {
        const cookies = await context.cookies('https://x.com');
        const found = cookies.find((c) => c.name === 'auth_token' && c.value);
        if (found && (page.url().includes('/home') || cookies.some((c) => c.name === 'ct0'))) {
          authToken = found.value;
          break;
        }
        await new Promise((r) => setTimeout(r, 1500));
      }

      if (session.cancelled) {
        session.status = 'CANCELLED';
        return;
      }
      if (!authToken) {
        session.status = 'EXPIRED';
        session.error = 'Login timeout (5m)';
        return;
      }

      const storageState = await context.storageState();
      const finalUsername = cleanUser || `x_user_${Date.now().toString().slice(-5)}`;
      const account = await TwitterAccount.findOneAndUpdate(
        { user: userId, username: finalUsername },
        {
          user: userId,
          username: finalUsername,
          context: { niche: niche || 'Technology' },
          authToken,
          sessionData: JSON.stringify(storageState),
          isActive: true,
          simulation: false,
          needsReconnect: false,
        },
        { upsert: true, returnDocument: 'after' }
      );

      session.account = account;
      session.status = 'CONNECTED';
      logger.info(`[Playwright] Connected @${finalUsername}`);
    } catch (err) {
      session.status = session.cancelled ? 'CANCELLED' : 'FAILED';
      session.error = err.message;
      logger.error(`[Playwright] Login error: ${err.message}`);
    } finally {
      if (browser) await browser.close().catch(() => {});
      releaseSlot();
    }
  })();

  return { connectionId, status: session.status };
}

export function getConnectionStatus(connectionId) {
  const s = sessions.get(connectionId);
  if (!s) return null;
  return { connectionId: s.id, status: s.status, account: s.account, error: s.error };
}

export async function cancelConnection(connectionId) {
  const s = sessions.get(connectionId);
  if (!s) return false;
  s.cancelled = true;
  s.status = 'CANCELLED';
  if (s.browser) await s.browser.close().catch(() => {});
  return true;
}

export async function browserPostTweet(account, text) {
  if (!account?.sessionData) throw new Error('NO_SESSION_DATA');
  await acquireSlot();
  const storageState = JSON.parse(account.sessionData);
  const browser = await chromium.launch({ headless: isHeadless(), ...(process.platform === 'win32' ? { channel: 'chrome' } : {}) });
  try {
    const context = await browser.newContext({ storageState, viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto('https://x.com/compose/post', { waitUntil: 'domcontentloaded', timeout: getTimeout() });

    const editor = page.locator('textarea[aria-label="What\'s happening?"], [data-testid="tweetTextarea_0"], div[role="textbox"]').first();
    await editor.waitFor({ state: 'visible', timeout: getTimeout() });
    await editor.click();
    await editor.fill(text);

    const postBtn = page.locator('[role="dialog"] button:has-text("Post"), [data-testid="tweetButton"]').first();
    await postBtn.waitFor({ state: 'visible', timeout: getTimeout() });
    if (await postBtn.isDisabled()) throw new Error('SUBMIT_BUTTON_NOT_READY');
    await postBtn.click();

    await page.locator('[data-testid="toast"]').waitFor({ state: 'visible', timeout: getTimeout() });
    return { status: 'published' };
  } finally {
    await browser.close().catch(() => {});
    releaseSlot();
  }
}

export async function testControlledComposer(htmlFixture, text, headlessOverride) {
  await acquireSlot();
  const headless = typeof headlessOverride === 'boolean' ? headlessOverride : isHeadless();
  const browser = await chromium.launch({ headless });
  try {
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 } });
    const page = await context.newPage();
    await page.setContent(htmlFixture, { waitUntil: 'domcontentloaded' });
    const editor = page.locator('textarea[aria-label="What\'s happening?"], [data-testid="tweetTextarea_0"], div[role="textbox"]').first();
    await editor.waitFor({ state: 'visible', timeout: getTimeout() });
    await editor.fill(text);
    const actualValue = await editor.inputValue();
    const postBtn = page.locator('[role="dialog"] button:has-text("Post"), [data-testid="tweetButton"]').first();
    await postBtn.waitFor({ state: 'visible', timeout: getTimeout() });
    await postBtn.click();
    await page.locator('[data-testid="toast"]').waitFor({ state: 'visible', timeout: getTimeout() });
    return { ok: actualValue === text, actualValue };
  } finally {
    await browser.close().catch(() => {});
    releaseSlot();
  }
}
