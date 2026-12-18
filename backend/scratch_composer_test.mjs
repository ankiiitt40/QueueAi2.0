import { chromium } from 'playwright';

const b = await chromium.launch({ headless: true });
const p = await b.newPage();
await p.setContent(`
  <aside><button id="sidebar-post" type="button">Post</button></aside>
  <div role="dialog">
    <textarea aria-label="What's happening?" placeholder="What's happening?" rows="4"></textarea>
    <button id="composer-post" type="button" disabled>Post</button>
    <div id="status"></div>
    <div id="count">0</div>
  </div>
  <script>
    const ta = document.querySelector('textarea');
    const btn = document.getElementById('composer-post');
    let submits = 0;
    ta.addEventListener('input', () => {
      setTimeout(() => { btn.disabled = ta.value.trim().length === 0; }, 100);
    });
    btn.addEventListener('click', () => {
      submits++;
      document.getElementById('status').textContent = 'SUBMITTED';
      document.getElementById('count').textContent = String(submits);
    });
    document.getElementById('sidebar-post').addEventListener('click', () => {
      document.getElementById('status').textContent = 'WRONG_SIDEBAR_CLICK';
    });
  </script>
`);

const editor = p.locator('textarea[aria-label="What\'s happening?"]').first();
await editor.waitFor({ state: 'visible', timeout: 5000 });
console.log('EDITOR_FOUND');
await editor.fill('Controlled sandbox post without data-testid');
const val = await editor.inputValue();
if (val !== 'Controlled sandbox post without data-testid') throw new Error('TEXT_VERIFIED_FAILED');
console.log('TEXT_VERIFIED:', val);

const postBtn = p.locator('[role="dialog"] button:has-text("Post")').first();
await p.waitForFunction((el) => el && !el.disabled, await postBtn.elementHandle(), { timeout: 5000 });
console.log('SUBMIT_BUTTON_ENABLED');
await postBtn.click();
const status = await p.locator('#status').textContent();
const count = await p.locator('#count').textContent();
if (status !== 'SUBMITTED' || count !== '1') throw new Error(`SUBMISSION_FAILED: ${status} (${count})`);
console.log('SUBMISSION_VERIFIED:', status, 'count=' + count);
await b.close();
