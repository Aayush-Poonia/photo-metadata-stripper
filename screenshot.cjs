// Test the production build in a real Chromium browser:
// load the sample photo, verify EXIF metadata is displayed, click Strip,
// verify the before/after panel appears, take desktop + mobile screenshots.
const { chromium } = require('playwright-core');
const { spawn } = require('child_process');
const path = require('path');

const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
const PORT = 4173;
const URL = `http://127.0.0.1:${PORT}/`;

function waitForServer() {
  // poll the port until it answers (avoids relying on vite log output)
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      const req = require('http').get(URL, (res) => { res.resume(); resolve(); });
      req.on('error', () => {
        if (Date.now() - start > 20000) return reject(new Error('server did not start'));
        setTimeout(tick, 300);
      });
    };
    tick();
  });
}

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', path.join(__dirname, 'dist')], {
    cwd: __dirname, stdio: ['ignore', 'pipe', 'pipe'],
  });
  await waitForServer();
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  try {
    // Desktop
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('console', (m) => { if (m.type() === 'error') console.log('console error:', m.text()); });
    page.on('pageerror', (e) => console.log('page error:', e.message));
    await page.goto(URL, { waitUntil: 'networkidle' });
    await page.getByText('Sample 1 — mountains').click();
    await page.waitForSelector('.meta-table', { timeout: 10000 });
    const body = await page.textContent('body');
    const checks = {
      'Canon EOS R6 shown': body.includes('Canon EOS R6'),
      'GPS latitude shown': body.includes('28.613900'),
      'Google Maps link shown': !!(await page.locator('a[href*="maps.google.com"]').count()),
      'ISO 100 shown': body.includes('100'),
      'f/2.8 shown': body.includes('f/2.8'),
      'Date taken shown': body.includes('2026'),
    };
    console.log('Desktop checks:', JSON.stringify(checks, null, 2));
    // Strip test
    await page.getByText('Strip metadata').click();
    await page.waitForSelector('.after', { timeout: 10000 });
    const after = await page.textContent('.after');
    console.log('After panel:', after.replace(/\s+/g, ' ').slice(0, 300));
    console.log('Strip check — fields go to 0:', after.includes('→ 0'));
    await page.locator('.result').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(__dirname, 'screenshot-desktop.png') }); // viewport only, not full-page

    // Mobile
    const mob = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await mob.goto(URL, { waitUntil: 'networkidle' });
    await mob.getByText('Sample 1 — mountains').click();
    await mob.waitForSelector('.meta-table', { timeout: 10000 });
    await mob.getByText('Strip metadata').click();
    await mob.waitForSelector('.after', { timeout: 10000 });
    await mob.locator('.strip-box').scrollIntoViewIfNeeded();
    await mob.screenshot({ path: path.join(__dirname, 'screenshot-mobile.png') }); // viewport only, not full-page
    console.log('Mobile screenshot taken, metadata table present:', !!(await mob.locator('.meta-table').count()));
    console.log('ALL TESTS DONE');
  } finally {
    await browser.close();
    server.kill();
  }
})().catch((e) => { console.error('TEST FAILED:', e); process.exit(1); });
