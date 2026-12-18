
import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
import { connectDB } from '../config/db.js';
import TwitterAccount from '../models/TwitterAccount.js';

const runDiagnostic = async () => {
  await connectDB();
  const account = await TwitterAccount.findOne();
  if (!account) {
    console.error('No account found in DB');
    process.exit(1);
  }

  const username = account.username;
  console.log(`Diagnostic for @${username}...`);

  const storagePath = path.resolve('sessions', `${username}_state.json`);
  if (!fs.existsSync(storagePath)) {
    console.error(`Session file not found: ${storagePath}`);
    process.exit(1);
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ storageState: storagePath });
  const page = await context.newPage();

  try {
    console.log('Navigating to X Home (Headless)...');
    await page.goto('https://x.com/home', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await new Promise(r => setTimeout(r, 5000));
    
    const screenshotPath = path.resolve('artifacts', `diag_${username}.png`);
    if (!fs.existsSync('artifacts')) fs.mkdirSync('artifacts', { recursive: true });
    
    await page.screenshot({ path: screenshotPath });
    console.log(`Screenshot saved to: ${screenshotPath}`);

    const isLogin = page.url().includes('login');
    if (isLogin) {
      console.error('❌ SESSION EXPIRED: Browser is on Login page');
    } else {
      console.log('✅ SESSION ACTIVE: Browser is on Home page');
    }

  } catch (err) {
    console.error(`Diagnostic failed: ${err.message}`);
  } finally {
    await browser.close();
    process.exit(0);
  }
};

runDiagnostic();
