import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const EDGE =
  process.env.EDGE_PATH ??
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const outDir = path.resolve('tests/states');
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  locale: 'zh-CN',
  timezoneId: 'Asia/Shanghai',
});
const page = await context.newPage();
const errors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
});
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

await page.goto(`${BASE}/#/vocabulary`, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await page.getByTestId('flip-card').click();
await page.waitForTimeout(800);
await page.screenshot({ path: path.join(outDir, 'vocab-back.png'), fullPage: true });
await page.getByTestId('flip-back').click();
await page.getByTestId('vocab-tab-list').click();
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(outDir, 'vocab-list.png'), fullPage: true });

await page.getByTestId('vocab-tab-quiz').click();
await page.getByTestId('quiz-start').click();
await page.waitForTimeout(300);
await page.getByTestId('quiz-option-0').click();
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(outDir, 'vocab-quiz.png'), fullPage: true });

// Report empty state via settings reset.
await page.goto(`${BASE}/#/report`, { waitUntil: 'networkidle' });
await page.waitForTimeout(350);
await page.getByTestId('profile-button').click();
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(outDir, 'settings-modal.png'), fullPage: false });
await page.getByTestId('reset-progress').click();
await page.waitForTimeout(150);
await page.getByTestId('confirm-reset').click();
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(outDir, 'report-fresh.png'), fullPage: true });

// Tablet layout.
await page.setViewportSize({ width: 768, height: 1024 });
await page.goto(`${BASE}/#/overview`, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(outDir, 'overview-tablet.png'), fullPage: true });

// Small mobile overflow checks.
await page.setViewportSize({ width: 360, height: 780 });
for (const route of ['overview', 'vocabulary', 'listening', 'reading', 'writing', 'translation', 'report']) {
  await page.goto(`${BASE}/#/${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const info = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  console.log(`360px ${route}: ${info.overflow ? 'OVERFLOW' : 'ok'} (${info.scrollWidth}/${info.innerWidth})`);
}

console.log(errors.length ? errors.join('\n') : 'No console or page errors.');
await browser.close();
