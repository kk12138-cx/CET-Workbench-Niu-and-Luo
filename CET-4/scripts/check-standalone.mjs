/**
 * Verifies the offline single-file build by opening it over file:// with no
 * dev server involved. Captures screenshots under tests/standalone/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const EDGE =
  process.env.EDGE_PATH ??
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const root = path.resolve('离线版/index.html');
const url = pathToFileURL(root).href;
const outDir = path.resolve('tests/standalone');
fs.mkdirSync(outDir, { recursive: true });

const results = [];
const errors = [];
const externalRequests = [];
const check = (name, ok, extra = '') => {
  results.push({ name, ok: Boolean(ok) });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`);
};

const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  locale: 'zh-CN',
  timezoneId: 'Asia/Shanghai',
  acceptDownloads: true,
});
const page = await context.newPage();
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
});
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
page.on('request', (req) => {
  if (!req.url().startsWith('file:') && !req.url().startsWith('data:')) {
    externalRequests.push(req.url());
  }
});

console.log(`Opening ${url}`);
await page.goto(url, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(600);

check('offline page renders dashboard', await page.getByTestId('dashboard').isVisible());
check(
  'demo state loads (2 / 5 plan)',
  (await page.locator('.plan-summary-text').innerText()).includes('2'),
);
check(
  'hash route initialized under file://',
  page.url().includes('#/overview'),
  page.url().split('#')[1] ?? '',
);
const fontReport = await page.evaluate(() => ({
  fraunces: document.fonts.check('16px "Fraunces Variable"'),
  manrope: document.fonts.check('16px "Manrope Variable"'),
  loaded: [...document.fonts].map((font) => `${font.family}:${font.status}`).slice(0, 8),
}));
check('bundled Fraunces font loaded', fontReport.fraunces, fontReport.loaded.join(', '));
check('bundled Manrope font loaded', fontReport.manrope);

const storage = await page.evaluate(() => {
  try {
    localStorage.setItem('__cet4_probe__', 'ok');
    const value = localStorage.getItem('__cet4_probe__');
    localStorage.removeItem('__cet4_probe__');
    return { ok: value === 'ok', error: '' };
  } catch (error) {
    return { ok: false, error: String(error) };
  }
});
check('localStorage works on file://', storage.ok, storage.error);

await page.screenshot({ path: path.join(outDir, 'offline-overview.png'), fullPage: true });

// Navigate through hash links and make a real change, then reload to test persistence.
await page.locator('.sidebar').getByRole('link', { name: '词汇', exact: true }).click();
await page.waitForTimeout(500);
check('hash navigation to vocabulary works', page.url().includes('#/vocabulary'));
check('offline vocabulary page renders', await page.getByTestId('vocabulary-page').isVisible());
const firstWord = await page.getByTestId('flash-word').innerText();
await page.getByTestId('flip-card').click();
await page.waitForTimeout(750);
check('flashcard flips offline', await page.getByTestId('flash-meaning').isVisible());
await page.getByTestId('assess-known').click();
await page.waitForTimeout(400);
const secondWord = await page.getByTestId('flash-word').innerText();
check('assessment advances offline', secondWord !== firstWord, `${firstWord} -> ${secondWord}`);

await page.reload({ waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);
check('route survives reload offline', page.url().includes('#/vocabulary'));
check('vocabulary page survives reload offline', await page.getByTestId('vocabulary-page').isVisible());
const masteredText = await page.locator('.head-stat').nth(1).innerText();
check(
  'progress persists in localStorage after reload',
  /已掌握\s*19\s*\/\s*80/.test(masteredText),
  masteredText.replace(/\s+/g, ' '),
);

await page.locator('.sidebar').getByRole('link', { name: '学习报告', exact: true }).click();
await page.waitForTimeout(500);
check('report page renders offline', await page.getByTestId('report-page').isVisible());
await page.screenshot({ path: path.join(outDir, 'offline-report.png'), fullPage: true });
const downloadPromise = page
  .waitForEvent('download', { timeout: 5000 })
  .catch(() => null);
await page.getByTestId('export-data').click();
const download = await downloadPromise;
check(
  'JSON export works offline',
  Boolean(download) && /^cet4-study-backup-\d{4}-\d{2}-\d{2}\.json$/.test(download.suggestedFilename()),
  download?.suggestedFilename() ?? 'no download event',
);

// Playback button in the offline build (TTS is browser-provided, not a network call).
await page.goto(`${url}#/listening/l3`, { waitUntil: 'load' });
await page.waitForTimeout(500);
await page.getByTestId('listen-play').click();
await page.waitForTimeout(900);
const playState = await page.getByTestId('listen-play').getAttribute('aria-label');
check('TTS play starts in offline build', playState === '暂停播放', playState ?? '');
await page.getByTestId('listen-play').click();

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(url, { waitUntil: 'load' });
await page.waitForTimeout(500);
check(
  'offline mobile has no horizontal overflow',
  await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
);
await page.screenshot({ path: path.join(outDir, 'offline-mobile.png'), fullPage: true });

console.log('\nExternal requests:', externalRequests.length ? externalRequests.join('\n') : 'none');
console.log('Console/page errors:', errors.length ? errors.join('\n') : 'none');
check('no external network requests', externalRequests.length === 0);
check('no console or page errors', errors.length === 0);

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
