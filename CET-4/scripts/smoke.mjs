import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const EDGE =
  process.env.EDGE_PATH ??
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const outDir = path.resolve('tests/smoke');
fs.mkdirSync(outDir, { recursive: true });

const results = [];
const errors = [];
const check = (name, condition, extra = '') => {
  results.push({ name, ok: Boolean(condition), extra });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`);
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

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);
check('overview loads', await page.getByTestId('dashboard').isVisible());
check(
  'demo plan is 2 of 5',
  (await page.locator('.plan-summary-text').innerText()).includes('2'),
);

// ---------------- vocabulary ----------------
await page.goto(`${BASE}/#/vocabulary`, { waitUntil: 'networkidle' });
await page.waitForTimeout(300);
const firstWord = await page.getByTestId('flash-word').innerText();
await page.getByTestId('flip-card').click();
await page.waitForTimeout(750);
check('flashcard flips to show meaning', await page.getByTestId('flash-meaning').isVisible());
await page.getByTestId('assess-known').click();
await page.waitForTimeout(350);
const secondWord = await page.getByTestId('flash-word').innerText();
check('assessing advances to another word', secondWord !== firstWord, `${firstWord} -> ${secondWord}`);

await page.getByTestId('vocab-tab-list').click();
await page.waitForTimeout(200);
await page.getByTestId('vocab-search').fill('access');
await page.waitForTimeout(200);
check('search finds access', await page.getByTestId('word-row-v001').isVisible());
await page.getByTestId('vocab-search').fill('');
await page.getByTestId('filter-mastered').click();
await page.waitForTimeout(200);
check('mastered filter applies', await page.locator('.word-row').count() > 0);
await page.getByTestId('filter-all').click();
await page.waitForTimeout(150);
await page.getByTestId('review-v001').click();
await page.waitForTimeout(350);
check(
  'review row opens flashcard',
  (await page.getByTestId('flash-word').innerText()) === 'access',
);

await page.getByTestId('vocab-tab-quiz').click();
await page.getByTestId('quiz-start').click();
for (let i = 0; i < 10; i += 1) {
  await page.getByTestId('quiz-option-0').click();
  await page.getByTestId('quiz-next').click();
  await page.waitForTimeout(120);
}
check('quiz shows result', await page.getByTestId('quiz-result').isVisible());
const quizResultText = await page.getByTestId('quiz-result').innerText();
check('quiz result shows score', /\/ 10/.test(quizResultText));
await page.screenshot({ path: path.join(outDir, 'quiz-result.png'), fullPage: true });
await page.getByTestId('vocab-tab-cards').click();

// ---------------- listening l3 ----------------
await page.goto(`${BASE}/#/listening/l3`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.getByTestId('listen-play').click();
await page.waitForTimeout(1800);
const scriptVisibleBefore = await page.locator('.listen-transcript').count();
if (!scriptVisibleBefore) {
  await page.getByTestId('toggle-script').click();
  await page.waitForTimeout(250);
}
check('transcript can be shown', await page.locator('.listen-transcript').isVisible());
await page.screenshot({ path: path.join(outDir, 'listening-l3.png'), fullPage: true });
const l3 = [2, 1, 3, 0];
for (let i = 0; i < l3.length; i += 1) {
  await page.getByTestId(`option-l3-q${i + 1}-${l3[i]}`).click();
}
check(
  'submit listening becomes enabled after all answers',
  await page.getByTestId('submit-listening').isEnabled(),
);
await page.getByTestId('submit-listening').click();
await page.waitForTimeout(450);
check('listening result shows', await page.getByTestId('listening-result').isVisible());
check(
  'listening result is 4 of 4',
  (await page.getByTestId('listening-result').innerText()).includes('4 / 4'),
);
await page.screenshot({ path: path.join(outDir, 'listening-l3-result.png'), fullPage: true });

// ---------------- reading r3 ----------------
await page.goto(`${BASE}/#/reading/r3`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
const r3 = [3, 1, 2, 0, 1];
for (let i = 0; i < r3.length; i += 1) {
  await page.getByTestId(`option-r3-q${i + 1}-${r3[i]}`).click();
}
check(
  'submit reading becomes enabled after all answers',
  await page.getByTestId('submit-reading').isEnabled(),
);
await page.getByTestId('submit-reading').click();
await page.waitForTimeout(500);
check('reading result shows', await page.getByTestId('reading-result').isVisible());
check(
  'reading result is 5 of 5',
  (await page.getByTestId('reading-result').innerText()).includes('5 / 5'),
);
check('reading explanations show', await page.locator('.question-explanation').count() === 5);
await page.screenshot({ path: path.join(outDir, 'reading-r3-result.png'), fullPage: true });

// ---------------- writing w1 ----------------
await page.goto(`${BASE}/#/writing/w1`, { waitUntil: 'networkidle' });
await page.waitForTimeout(350);
const essay =
  'Part-time jobs can be a valuable part of college life. Students can gain practical experience, improve their communication skills, and learn how to manage their time wisely. They can also understand how the real world works and become more independent. However, they should not let work take priority over their studies. A sensible balance between work and learning is the key to real growth. Therefore, I believe that college students should be allowed to take part-time jobs as long as their academic performance is not affected. With careful planning, a part-time job can be a bridge between the classroom and the future.';
await page.getByTestId('writing-editor').fill('Short draft.');
await page.waitForTimeout(150);
check('writing submit disabled under 80 words', await page.getByTestId('submit-writing').isDisabled());
await page.getByTestId('writing-editor').fill(essay);
await page.waitForTimeout(200);
const wordCountText = await page.getByTestId('writing-word-count').innerText();
check('word count updates', parseInt(wordCountText, 10) > 80, wordCountText);
check('writing submit enabled after enough words', await page.getByTestId('submit-writing').isEnabled());
await page.getByTestId('toggle-sample').click();
await page.waitForTimeout(250);
check('sample essay opens', await page.getByTestId('sample-essay').isVisible());
await page.getByTestId('submit-writing').click();
await page.waitForTimeout(350);
check('writing done banner shows', await page.getByTestId('writing-done').isVisible());
await page.screenshot({ path: path.join(outDir, 'writing-w1-done.png'), fullPage: true });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(500);
check(
  'writing draft persists after reload',
  (await page.getByTestId('writing-editor').inputValue()).includes('Part-time jobs'),
);
check('writing completion persists after reload', await page.getByTestId('writing-done').isVisible());

// ---------------- translation t1 ----------------
await page.goto(`${BASE}/#/translation/t1`, { waitUntil: 'networkidle' });
await page.waitForTimeout(350);
const translation =
  'The 24 Solar Terms is a system of time knowledge developed by the ancient Chinese based on the changes in the sun’s position throughout the year. It was used to guide agricultural production and daily life. It divides a year into twenty-four stages, each lasting about fifteen days, and people arrange sowing, harvesting, and daily routines according to it. In 2016, the 24 Solar Terms was added to UNESCO’s Representative List of the Intangible Cultural Heritage of Humanity. Today, many schools help young people feel the charm of this traditional wisdom through activities such as handicrafts and farming experiences.';
await page.getByTestId('translation-editor').fill(translation);
await page.waitForTimeout(200);
check('translation submit enabled', await page.getByTestId('submit-translation').isEnabled());
await page.getByTestId('toggle-reference').click();
await page.waitForTimeout(250);
check('reference translation opens', await page.getByTestId('reference-translation').isVisible());
await page.getByTestId('submit-translation').click();
await page.waitForTimeout(350);
check('translation done banner shows', await page.getByTestId('translation-done').isVisible());
await page.screenshot({ path: path.join(outDir, 'translation-t1-done.png'), fullPage: true });

// ---------------- report ----------------
await page.goto(`${BASE}/#/report`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
const reportText = await page.getByTestId('report-page').innerText();
const completedMetric = await page.locator('.report-metrics .metric-card').nth(2).innerText();
check('report shows 8 completed exercises', completedMetric.includes('8'));
check('report timeline includes translation', reportText.includes('翻译 · 二十四节气'));
check('report badge output unlocked', (await page.getByTestId('badge-output-1').innerText()).includes('已点亮'));
await page.screenshot({ path: path.join(outDir, 'report-after.png'), fullPage: true });

// ---------------- settings ----------------
await page.getByTestId('profile-button').click();
await page.waitForTimeout(350);
check('settings modal opens', await page.locator('[role="dialog"]').isVisible());
await page.getByTestId('settings-name').fill('测试同学');
await page.getByRole('button', { name: '30 词', exact: true }).click();
await page.getByTestId('save-settings').click();
await page.waitForTimeout(350);
check('save closes settings', (await page.locator('[role="dialog"]').count()) === 0);
await page.goto(`${BASE}/#/overview`, { waitUntil: 'networkidle' });
await page.waitForTimeout(350);
check('greeting reflects new name', (await page.locator('.dash-greeting').innerText()).includes('测试同学'));
check('daily goal updates to 30', (await page.locator('.side-goal-count').innerText()).includes('30'));
await page.screenshot({ path: path.join(outDir, 'overview-after.png'), fullPage: true });

await page.getByTestId('profile-button').click();
await page.waitForTimeout(300);
await page.getByTestId('reset-progress').click();
await page.getByTestId('confirm-reset').click();
await page.waitForTimeout(400);
check('fresh state plan is 0 of 5', (await page.locator('.plan-summary-text').innerText()).includes('0'));
check('fresh state hides demo chip', (await page.locator('.demo-chip').count()) === 0);
await page.screenshot({ path: path.join(outDir, 'overview-fresh.png'), fullPage: true });
await page.getByTestId('profile-button').click();
await page.waitForTimeout(300);
await page.getByRole('button', { name: '载入示例进度' }).click();
await page.getByTestId('confirm-reset').click();
await page.waitForTimeout(400);
check('demo state restored', (await page.locator('.demo-chip').count()) === 1);

// ---------------- mobile ----------------
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${BASE}/#/overview`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
check('mobile has no horizontal overflow', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
await page.getByTestId('open-sidebar').click();
await page.waitForTimeout(350);
check('mobile sidebar opens', await page.locator('.sidebar.is-open').isVisible());
await page.screenshot({ path: path.join(outDir, 'mobile-sidebar.png'), fullPage: false });
await page.locator('.sidebar').getByRole('link', { name: '阅读', exact: true }).click();
await page.waitForTimeout(500);
check('mobile nav to reading works', page.url().includes('#/reading'));
const overflowPages = ['/vocabulary', '/listening', '/reading', '/writing', '/translation', '/report'];
for (const p of overflowPages) {
  await page.goto(`${BASE}/#${p}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(`mobile no overflow ${p}`, !overflow);
}
await page.goto(`${BASE}/#/vocabulary`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(outDir, 'mobile-vocab.png'), fullPage: true });
await page.goto(`${BASE}/#/reading/r3`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(outDir, 'mobile-reading.png'), fullPage: false });
await page.goto(`${BASE}/#/listening/l3`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(outDir, 'mobile-listening.png'), fullPage: false });
await page.goto(`${BASE}/#/writing/w1`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(outDir, 'mobile-writing.png'), fullPage: false });

console.log('\n--- console/page errors ---');
console.log(errors.length ? errors.join('\n') : 'none');
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) console.log('FAILED:', failed.map((r) => r.name).join('; '));
await browser.close();
process.exit(failed.length ? 1 : 0);
