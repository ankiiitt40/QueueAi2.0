import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { validateText } from '../src/services/outcome.js';

async function fixture(browser, legacy, parts, outcome, media = false) {
  const context = await browser.newContext({ offline: true });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(2000);
    const editor = legacy ? '<div contenteditable role="textbox" aria-label="Post"></div>' : '<textarea aria-label="Post"></textarea>';
    await page.setContent(parts.map(() => editor).join('') +
      '<input type=file aria-label="Media"><button disabled>Post</button><output></output>');
    const button = page.getByRole('button', { name: 'Post' });
    assert.ok(await button.isDisabled());
    if (!validateText(parts)) return 'invalid';
    const editors = page.getByRole('textbox', { name: 'Post' });
    await page.evaluate(outcome => {
      const button = document.querySelector('button');
      document.oninput = () => { button.disabled = outcome === 'disabled'; };
      button.onclick = () => {
        button.disabled = true;
        document.querySelector('output').textContent = outcome;
      };
    }, outcome);
    for (const [index, text] of parts.entries()) await editors.nth(index).fill(text);
    if (media) await page.getByLabel('Media').setInputFiles({ name: 'fixture.txt', mimeType: 'text/plain', buffer: Buffer.from('fixture') });
    if (!await button.isEnabled()) return 'disabled';
    await button.click();
    const result = await page.locator('output').textContent();
    return result === 'sample-123' ? 'simulated' : result === 'rejected' ? 'failed' : 'unknown_outcome';
  } finally { await context.close(); }
}

test('offline Chromium modern and legacy composer', async () => {
  const browser = await chromium.launch({ headless: true, timeout: 15000 });
  try {
    for (const legacy of [false, true]) {
      assert.equal(await fixture(browser, legacy, [''], ''), 'invalid');
      assert.equal(await fixture(browser, legacy, ['text'], 'disabled'), 'disabled');
      assert.equal(await fixture(browser, legacy, ['one','two'], 'sample-123', true), 'simulated');
      assert.equal(await fixture(browser, legacy, ['one'], 'rejected'), 'failed');
      assert.equal(await fixture(browser, legacy, ['one'], ''), 'unknown_outcome');
      assert.equal(browser.contexts().length, 0);
    }
    const page = await browser.newPage();
    await assert.rejects(page.getByRole('textbox').waitFor({ timeout: 100 }), /Timeout/);
    const crashed = page.waitForEvent('crash', { timeout: 5000 });
    const cdp = await page.context().newCDPSession(page);
    cdp.send('Page.crash').catch(() => {});
    await crashed;
  } finally { await browser.close(); }
});
