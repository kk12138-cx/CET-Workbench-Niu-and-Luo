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

/**
 * The wallpaper is one fixed picture and the glass draws over the viewport.
 * A tall viewport lets that fixed picture cover a whole long page, so the
 * screenshot shows what the page looks like, not a cut-off first screen.
 */
async function capture({ hash, viewport, file, wait = 700 }) {
  await page.setViewportSize(viewport);
  await page.goto(`${BASE}${hash}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(wait);
  const height = await page.evaluate(() =>
    Math.ceil(document.documentElement.scrollHeight),
  );
  await page.setViewportSize({
    width: viewport.width,
    height: Math.min(3200, Math.max(viewport.height, height)),
  });
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(outDir, file), fullPage: false });
}

await capture({
  hash: '/#/overview',
  viewport: { width: 1440, height: 1000 },
  file: 'overview-desktop.png',
});

const pages = [
  ['vocabulary', 'vocabulary'],
  ['listening', 'listening'],
  ['reading', 'reading'],
  ['writing', 'writing'],
  ['translation', 'translation'],
  ['report', 'report'],
];
for (const [hash, name] of pages) {
  await capture({
    hash: `/#/${hash}`,
    viewport: { width: 1440, height: 1000 },
    file: `${name}-desktop.png`,
    wait: 600,
  });
}

await capture({
  hash: '/#/reading/r1',
  viewport: { width: 1440, height: 1000 },
  file: 'reading-r1-desktop.png',
  wait: 550,
});

await capture({
  hash: '/#/listening/l1',
  viewport: { width: 1440, height: 1000 },
  file: 'listening-l1-desktop.png',
  wait: 550,
});

await capture({
  hash: '/#/overview',
  viewport: { width: 390, height: 844 },
  file: 'overview-mobile.png',
  wait: 600,
});

console.log(errors.length ? errors.join('\n') : 'No console or page errors.');
await browser.close();
