import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const EDGE =
  process.env.EDGE_PATH ??
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const outDir = path.resolve(process.argv[2] ?? 'tests/screenshots');
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  locale: 'zh-CN',
  timezoneId: 'Asia/Shanghai',
});
const page = await context.newPage();
const errors = [];
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`);
});
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(700);
await page.screenshot({ path: path.join(outDir, 'overview-desktop.png'), fullPage: true });

const pages = [
  ['vocabulary', 'vocabulary'],
  ['listening', 'listening'],
  ['reading', 'reading'],
  ['writing', 'writing'],
  ['translation', 'translation'],
  ['report', 'report'],
];
for (const [hash, name] of pages) {
  await page.goto(`${BASE}/#/${hash}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(550);
  await page.screenshot({
    path: path.join(outDir, `${name}-desktop.png`),
    fullPage: true,
  });
}

await page.goto(`${BASE}/#/reading/r1`, { waitUntil: 'networkidle' });
await page.waitForTimeout(450);
await page.screenshot({ path: path.join(outDir, 'reading-r1-desktop.png'), fullPage: true });

await page.goto(`${BASE}/#/listening/l1`, { waitUntil: 'networkidle' });
await page.waitForTimeout(450);
await page.screenshot({ path: path.join(outDir, 'listening-l1-desktop.png'), fullPage: true });

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${BASE}/#/overview`, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(outDir, 'overview-mobile.png'), fullPage: true });

console.log(errors.length ? errors.join('\n') : 'No console or page errors.');
await browser.close();
