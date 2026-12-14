#!/usr/bin/env node
/**
 * 晨读 · CET-4 学习工作台 —— 端到端验收 / 回归测试
 *
 * 运行（任选其一，均可在工作区根目录执行）：
 *   node CET-4/tests/e2e.mjs
 *   cd CET-4 && node tests/e2e.mjs      （等价于 npm run test:e2e）
 *
 * 可选环境变量：
 *   BASE_URL   默认 http://127.0.0.1:5173
 *   EDGE_PATH  默认 C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe
 *   HEADED=1   有头模式调试（默认无头）
 *
 * 说明：
 * - 使用 playwright-core + 本机 Edge（headless），不依赖 @playwright/test。
 * - 桌面用例共用一个全新 context（1440×1000、zh-CN、Asia/Shanghai、空 localStorage → 示例进度），
 *   按业务顺序累积状态：示例 → 词汇/自测 → 听力 l3 → 阅读 r3 → 写作 w1 → 翻译 t1 → 报告
 *   → 设置改名/目标日/词量 → 清空进度（全新状态）→ 载入示例 → 恢复默认设置。
 * - 移动端用例使用独立 context（390×844），只做导航与布局检查，不改动进度。
 * - 每个用例结束后都会断言 console error / pageerror 为空（仅过滤可解释的 TTS / 自动播放错误，
 *   过滤项写入 QA.md 与 tests/qa/last-run.json）。
 * - 结果同时打印到 stdout 并写入 tests/qa/last-run.json；截图输出到 tests/qa/。
 *
 * 若 Edge 无法启动（例如沙箱 spawn EPERM），脚本会给出明确提示并以退出码 2 结束，
 * 同时写入 tests/qa/last-run.json（status: "launch-failed"），不会反复重试。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const QA_DIR = path.join(__dirname, 'qa');
const FAIL_DIR = path.join(QA_DIR, 'failures');
const REPORT_PATH = path.join(QA_DIR, 'last-run.json');
const BASE = (process.env.BASE_URL ?? 'http://127.0.0.1:5173').replace(/\/+$/, '');
const EDGE =
  process.env.EDGE_PATH ??
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const HEADLESS = process.env.HEADED !== '1';
const TIMEOUT = 8000;

fs.mkdirSync(QA_DIR, { recursive: true });
fs.mkdirSync(FAIL_DIR, { recursive: true });

/* ------------------------------------------------------------------ */
/* 基础工具                                                             */
/* ------------------------------------------------------------------ */

const norm = (value) =>
  String(value ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const pad2 = (n) => String(n).padStart(2, '0');

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 在 Asia/Shanghai 时区下取“今天”的 YYYY-MM-DD（与浏览器 context 的时区一致）。 */
function shanghaiTodayKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function addDaysToKey(key, amount) {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + amount));
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

function dayNumber(key) {
  const [year, month, day] = key.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

function daysBetweenKeys(from, to) {
  return Math.round(dayNumber(to) - dayNumber(from));
}

function formatDateCN(key) {
  const [year, month, day] = key.split('-').map(Number);
  return `${year}年${month}月${day}日`;
}

/** 与 src/lib/date.ts getDefaultTargetDate 保持一致：下一个 6/12 或 12/12。 */
function defaultTargetFromToday(today) {
  const year = Number(today.slice(0, 4));
  const candidates = [`${year}-06-12`, `${year}-12-12`, `${year + 1}-06-12`];
  return candidates.find((candidate) => candidate >= today) ?? `${year + 1}-06-12`;
}

const TODAY = shanghaiTodayKey();
const DEFAULT_TARGET = defaultTargetFromToday(TODAY);
const DEFAULT_TARGET_CN = formatDateCN(DEFAULT_TARGET);
const NEW_TARGET = addDaysToKey(TODAY, 60);
const NEW_TARGET_CN = formatDateCN(NEW_TARGET);

/* 用于写作/翻译词数测试的固定句子（18 个英文单词，无连字符/撇号，词数可精确预期）。 */
const ESSAY_SENTENCE =
  'Students should take part time jobs because they can learn how to manage time and communicate with others.';
const countEnglishWords = (text) =>
  (text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) ?? []).length;
const SENTENCE_WORDS = countEnglishWords(ESSAY_SENTENCE);
if (SENTENCE_WORDS !== 18) {
  console.error(`测试常量错误：ESSAY_SENTENCE 应为 18 词，实际 ${SENTENCE_WORDS} 词`);
  process.exit(3);
}
const repeatSentence = (times) =>
  Array.from({ length: times }, () => ESSAY_SENTENCE).join(' ');
const ESSAY_ONE = repeatSentence(1);
const ESSAY_SHORT = repeatSentence(3);
const ESSAY_LONG = repeatSentence(7);
const TRANS_SHORT = repeatSentence(2);
const TRANS_OK = repeatSentence(3);
const W_ONE = SENTENCE_WORDS * 1;
const W_SHORT = SENTENCE_WORDS * 3;
const W_LONG = SENTENCE_WORDS * 7;
const T_SHORT = SENTENCE_WORDS * 2;
const T_OK = SENTENCE_WORDS * 3;

/* 仅过滤可解释的 TTS / 自动播放相关控制台错误；命中项会记录到 notes 与 last-run.json。 */
const IGNORED_ERROR_PATTERNS = [
  /speechSynthesis/i,
  /SpeechSynthesis/i,
  /speech synthesis/i,
  /autoplay/i,
  /play\(\) failed/i,
  /play\(\) request was interrupted/i,
  /NotAllowedError/i,
  /AbortError: The play\(\)/i,
];

const STORAGE_KEY = 'cet4-morning-desk-v1';

/* ------------------------------------------------------------------ */
/* 断言与读取辅助                                                       */
/* ------------------------------------------------------------------ */

async function waitFonts(page) {
  try {
    await page.evaluate(() => document.fonts.ready.then(() => true));
  } catch {
    /* ignore */
  }
  await page.waitForTimeout(120);
}

async function gotoPage(ctx, hash, testId, { wait = 150 } = {}) {
  const { page } = ctx;
  await page.waitForTimeout(100);
  await page.goto(`${BASE}/#/${hash}`, {
    waitUntil: 'domcontentloaded',
    timeout: 20_000,
  });
  await page
    .locator(`[data-testid="${testId}"]`)
    .waitFor({ state: 'visible', timeout: 15_000 });
  await waitFonts(page);
  if (wait) await page.waitForTimeout(wait);
}

async function reloadPage(ctx, testId) {
  await ctx.page.waitForTimeout(220);
  await ctx.page.reload({ waitUntil: 'domcontentloaded', timeout: 20_000 });
  await ctx.page
    .locator(`[data-testid="${testId}"]`)
    .waitFor({ state: 'visible', timeout: 15_000 });
  await waitFonts(ctx.page);
}

async function settleText(locator, pattern, timeout = 5000) {
  try {
    await locator
      .filter({ hasText: pattern })
      .first()
      .waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
}

async function readState(page) {
  try {
    return await page.evaluate((key) => {
      try {
        const raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    }, STORAGE_KEY);
  } catch {
    return null;
  }
}

function summarizeState(state) {
  if (!state || typeof state !== 'object') return String(state);
  return JSON.stringify({
    name: state.name,
    targetDate: state.targetDate,
    dailyWordGoal: state.dailyWordGoal,
    isDemo: state.isDemo,
    activity: Array.isArray(state.activity) ? state.activity.length : null,
    wordProgress: state.wordProgress ? Object.keys(state.wordProgress).length : null,
    reading: state.readingResults ? Object.keys(state.readingResults) : null,
    listening: state.listeningResults ? Object.keys(state.listeningResults) : null,
    writing: state.writingDrafts
      ? Object.fromEntries(
          Object.entries(state.writingDrafts).map(([key, value]) => [
            key,
            { words: countEnglishWords(value?.text ?? ''), completed: value?.completed },
          ]),
        )
      : null,
    translation: state.translationDrafts
      ? Object.fromEntries(
          Object.entries(state.translationDrafts).map(([key, value]) => [
            key,
            { words: countEnglishWords(value?.text ?? ''), completed: value?.completed },
          ]),
        )
      : null,
  });
}

/** 期望 locator 的（第一个）可见文本匹配 pattern（string 按子串，RegExp 按匹配）；带轮询。 */
async function checkText(ctx, locator, pattern, label) {
  const regex =
    pattern instanceof RegExp
      ? pattern
      : new RegExp(escapeRegExp(String(pattern)));
  let actual = '';
  let ok = false;
  const deadline = Date.now() + 3500;
  while (Date.now() < deadline) {
    try {
      actual = norm(await locator.first().innerText({ timeout: 500 }));
    } catch {
      actual = '';
    }
    if (regex.test(actual)) {
      ok = true;
      break;
    }
    await ctx.page.waitForTimeout(100);
  }
  ctx.check(
    ok,
    `${label} — 期望匹配 ${regex}，实际为 "${actual.slice(0, 280)}"`,
  );
  return actual;
}

async function checkCount(ctx, locator, expected, label) {
  let actual = -1;
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    try {
      actual = await locator.count();
    } catch {
      actual = -1;
    }
    if (actual === expected) break;
    await ctx.page.waitForTimeout(100);
  }
  ctx.check(actual === expected, `${label} — 期望 ${expected} 个，实际 ${actual} 个`);
}

async function checkVisible(ctx, locator, expected, label) {
  let actual = null;
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    try {
      actual = await locator.first().isVisible();
    } catch {
      actual = false;
    }
    if (actual === expected) break;
    await ctx.page.waitForTimeout(100);
  }
  ctx.check(actual === expected, `${label} — 期望 visible=${expected}，实际 ${actual}`);
}

async function checkClass(ctx, locator, className, expected, label) {
  let classes = '';
  let ok = false;
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    try {
      classes = (await locator.first().getAttribute('class', { timeout: 500 })) ?? '';
    } catch {
      classes = '';
    }
    if (classes.split(/\s+/).includes(className) === expected) {
      ok = true;
      break;
    }
    await ctx.page.waitForTimeout(100);
  }
  ctx.check(
    ok,
    `${label} — 期望 class "${className}" ${expected ? '存在' : '不存在'}，实际 class="${classes.slice(0, 200)}"`,
  );
}

async function checkDisabled(ctx, locator, expected, label) {
  let actual = null;
  let ok = false;
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    try {
      actual = await locator.first().isDisabled({ timeout: 500 });
    } catch {
      actual = null;
    }
    if (actual === expected) {
      ok = true;
      break;
    }
    await ctx.page.waitForTimeout(100);
  }
  ctx.check(
    ok,
    `${label} — 期望 disabled=${expected}，实际 ${actual === null ? '元素不可用' : actual}`,
  );
}

async function checkAttr(ctx, locator, attr, expected, label) {
  const regex = expected instanceof RegExp ? expected : null;
  let actual = null;
  let ok = false;
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    try {
      actual = await locator.first().getAttribute(attr, { timeout: 500 });
    } catch {
      actual = null;
    }
    if (regex ? regex.test(actual ?? '') : actual === expected) {
      ok = true;
      break;
    }
    await ctx.page.waitForTimeout(100);
  }
  ctx.check(
    ok,
    `${label} — 期望 ${attr}=${regex ? `匹配 ${regex}` : JSON.stringify(expected)}，实际 ${JSON.stringify(actual)}`,
  );
}

async function checkValue(ctx, locator, expected, label) {
  let actual = null;
  let ok = false;
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    try {
      actual = await locator.first().inputValue({ timeout: 500 });
    } catch {
      actual = null;
    }
    if (actual === expected) {
      ok = true;
      break;
    }
    await ctx.page.waitForTimeout(100);
  }
  ctx.check(
    ok,
    `${label} — 期望值为 ${JSON.stringify(expected)}，实际 ${JSON.stringify(actual)}`,
  );
}

async function checkState(ctx, predicate, label) {
  let state = null;
  let ok = false;
  const deadline = Date.now() + 3500;
  while (Date.now() < deadline) {
    state = await readState(ctx.page);
    try {
      if (predicate(state)) {
        ok = true;
        break;
      }
    } catch {
      /* ignore */
    }
    await ctx.page.waitForTimeout(100);
  }
  ctx.check(
    ok,
    `${label} — localStorage 状态不符合预期；当前摘要：${summarizeState(state)}`,
  );
}

async function checkToast(ctx, expected, label) {
  let actual = '';
  let ok = false;
  const deadline = Date.now() + 2500;
  while (Date.now() < deadline) {
    try {
      actual = norm(await ctx.page.locator('.toast').first().innerText({ timeout: 300 }));
    } catch {
      actual = '';
    }
    if (actual.includes(expected)) {
      ok = true;
      break;
    }
    await ctx.page.waitForTimeout(80);
  }
  ctx.check(ok, `${label} — 期望 toast 包含 "${expected}"，实际 "${actual.slice(0, 200)}"`);
}

async function checkHash(ctx, expectedSuffix, label) {
  let actual = '';
  let ok = false;
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    actual = ctx.page.url();
    if (actual.endsWith(expectedSuffix)) {
      ok = true;
      break;
    }
    await ctx.page.waitForTimeout(100);
  }
  ctx.check(ok, `${label} — 期望 URL 以 ${expectedSuffix} 结尾，实际 ${actual}`);
}

async function checkTitle(ctx, expected, label) {
  let actual = '';
  let ok = false;
  const deadline = Date.now() + 2500;
  while (Date.now() < deadline) {
    try {
      actual = await ctx.page.title();
    } catch {
      actual = '';
    }
    if (actual === expected) {
      ok = true;
      break;
    }
    await ctx.page.waitForTimeout(100);
  }
  ctx.check(ok, `${label} — 期望文档标题「${expected}」，实际「${actual}」`);
}

async function browserTodayKey(page) {
  return await page.evaluate(() => {
    const now = new Date();
    const two = (value) => String(value).padStart(2, '0');
    return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  });
}

async function shot(ctx, name, { fullPage = true, animations = 'disabled', wait = 250 } = {}) {
  await waitFonts(ctx.page);
  await ctx.page.waitForTimeout(wait);
  const file = path.join(QA_DIR, `${name}.png`);
  await ctx.page.screenshot({ path: file, fullPage, animations });
  const rel = path.relative(path.join(__dirname, '..'), file).split(path.sep).join('/');
  ctx.screenshots.push(rel);
  console.log(`    📸 ${rel}`);
  return rel;
}

function goalButton(page, label) {
  return page.locator('.segmented-btn').filter({ hasText: new RegExp(`^${label}$`) });
}

async function openSettings(ctx) {
  const { page } = ctx;
  await page.locator('[data-testid="profile-button"]').click();
  const dialog = page.locator('[role="dialog"]');
  await dialog.waitFor({ state: 'visible', timeout: 5000 });
  await page
    .locator('[data-testid="settings-name"]')
    .waitFor({ state: 'visible', timeout: 5000 });
  return dialog;
}

async function closeSettingsEsc(ctx) {
  await ctx.page.keyboard.press('Escape');
  await ctx.page
    .locator('[role="dialog"]')
    .waitFor({ state: 'hidden', timeout: 4000 });
}

/* 移动端横向溢出检测：documentElement / body 的 scrollWidth 不得超过 innerWidth + 1。 */
async function checkNoOverflow(ctx, label) {
  await ctx.page.waitForTimeout(350);
  const metrics = await ctx.page.evaluate(() => {
    const vw = window.innerWidth;
    const docEl = document.documentElement;
    const body = document.body;
    const offenders = [];
    for (const el of Array.from(document.querySelectorAll('body *'))) {
      const style = getComputedStyle(el);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.position === 'fixed'
      ) {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.right > vw + 1 && rect.left < vw) {
        const cls =
          typeof el.className === 'string'
            ? el.className.split(/\s+/).filter(Boolean).slice(0, 2).join('.')
            : '';
        offenders.push(
          `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ''} [${Math.round(rect.left)}..${Math.round(rect.right)}]`,
        );
      }
    }
    return {
      vw,
      docScroll: docEl.scrollWidth,
      bodyScroll: body.scrollWidth,
      offenders: offenders.slice(0, 10),
    };
  });
  const ok = metrics.docScroll <= metrics.vw + 1 && metrics.bodyScroll <= metrics.vw + 1;
  ctx.check(
    ok,
    `${label}无横向溢出 — innerWidth=${metrics.vw}, documentElement.scrollWidth=${metrics.docScroll}, body.scrollWidth=${metrics.bodyScroll}${
      metrics.offenders.length ? `；越界元素：${metrics.offenders.join('，')}` : ''
    }`,
  );
  ctx.note(
    `移动端溢出检测 [${label}]：viewWidth=${metrics.vw}, docScroll=${metrics.docScroll}, bodyScroll=${metrics.bodyScroll}`,
  );
  return metrics;
}

/* ------------------------------------------------------------------ */
/* 用例：桌面端                                                         */
/* ------------------------------------------------------------------ */

/* T01 总览与桌面导航（示例初始状态） */
async function test01(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'overview', 'dashboard');

  await checkTitle(ctx, '总览 · 晨读 CET-4 学习工作台', '首页文档标题');
  await checkHash(ctx, '#/overview', '首页默认路由为 #/overview');
  await checkText(ctx, page.locator('.dash-greeting'), /Niu & Luo/, '首页问候显示示例用户名 Niu & Luo');
  await checkText(ctx, page.locator('.dash-day-status'), /今日清单\s*2\s*\/\s*5/, '示例状态：今日清单 2 / 5');
  await checkText(ctx, page.locator('.dash-hero-actions a.btn-primary'), /继续背词/, '示例状态：主 CTA 为「继续背词」');
  await checkAttr(ctx, page.locator('.dash-hero-actions a.btn-primary'), 'href', '#/vocabulary', '主 CTA 指向 #/vocabulary');

  const plan = {
    vocab: { text: [/背单词\s*8\s*\/\s*20\s*词/, /去背词/], done: false },
    listening: { text: [/练听力\s*精听\s*1\s*篇/, /已完成/], done: true },
    reading: { text: [/做阅读\s*精读\s*1\s*篇/, /已完成/], done: true },
    writing: { text: [/写一篇/, /去写作/], done: false },
    translation: { text: [/练翻译/, /去翻译/], done: false },
  };
  for (const [key, expected] of Object.entries(plan)) {
    const row = page.locator(`[data-testid="plan-${key}"]`);
    for (const pattern of expected.text) {
      await checkText(ctx, row, pattern, `今日清单 plan-${key} 文案`);
    }
    await checkClass(ctx, row, 'is-done', expected.done, `今日清单 plan-${key} 完成态`);
  }
  await checkCount(ctx, page.locator('.plan-row.is-done'), 2, '示例状态今日清单已完成 2 项');
  await checkText(ctx, page.locator('.plan-summary-text'), /2\s*\/\s*5\s*已完成/, '今日清单汇总 2 / 5 已完成');

  const stats = page.locator('.stat-strip .stat-item');
  await checkCount(ctx, stats, 4, '学习数据速览共 4 项');
  await checkText(ctx, stats.nth(0), /今日专注\s*22\s*分钟/, '速览：今日专注 22 分钟');
  await checkText(ctx, stats.nth(1), /连续打卡\s*7\s*天/, '速览：连续打卡 7 天');
  await checkText(ctx, stats.nth(2), /已掌握词汇\s*18\s*\/\s*80\s*词/, '速览：已掌握词汇 18 / 80 词');
  await checkText(ctx, stats.nth(3), /完成练习\s*4\s*项/, '速览：完成练习 4 项');

  const expectedDefaultDays = daysBetweenKeys(await browserTodayKey(page), DEFAULT_TARGET);
  await checkText(ctx, page.locator('.countdown-caption'), /距离目标考试日|今天就是目标考试日/, '倒计时说明文案');
  await checkText(ctx, page.locator('.countdown-date'), DEFAULT_TARGET_CN, `默认目标考试日显示为 ${DEFAULT_TARGET_CN}`);
  await checkText(ctx, page.locator('.countdown-number'), new RegExp(`^${expectedDefaultDays}\\s*天$`), `倒计时天数 ${expectedDefaultDays} 天`);

  const modules = {
    'module-vocab': [/已掌握\s*18\s*\/\s*80/, /下一个词：\s*contribute/, /继续背词/],
    'module-listening': [/已完成\s*2\s*\/\s*3/, /下一篇：\s*刷手机背后的隐藏成本/, /去精听/],
    'module-reading': [/已完成\s*2\s*\/\s*3/, /下一篇：\s*破损之物的第二次生命/, /去阅读/],
    'module-output': [/已完成\s*0\s*\/\s*6/, /下一题：\s*大学生是否应该做兼职/, /去写作/],
  };
  for (const [testId, patterns] of Object.entries(modules)) {
    for (const pattern of patterns) {
      await checkText(ctx, page.locator(`[data-testid="${testId}"]`), pattern, `模块卡片 ${testId}`);
    }
  }
  await checkText(ctx, page.locator('[data-testid="daily-word"]'), /[A-Za-z]{3,}/, '每日一词卡片有内容');
  await checkText(ctx, page.locator('.app-footer'), /所有进度保存在本机浏览器/, '页脚说明文案');

  const navLabels = (
    await page.locator('[data-testid="sidebar"] .nav-link').allInnerTexts()
  ).map(norm);
  ctx.check(
    navLabels.join('|') === '总览|词汇|听力|阅读|写作|翻译|学习报告',
    `侧边栏 7 个导航项完整（实际 ${navLabels.join('|')}）`,
  );

  await shot(ctx, '01-overview-desktop');

  /* 导航：侧边栏 → 词汇 → 总览 → 模块卡片 → 阅读列表 → 总览 */
  await page
    .locator('[data-testid="sidebar"] .nav-link')
    .filter({ hasText: /^词汇$/ })
    .click();
  await page.locator('[data-testid="vocabulary-page"]').waitFor({ state: 'visible' });
  await checkHash(ctx, '#/vocabulary', '点击侧边栏「词汇」后路由为 #/vocabulary');
  await checkText(ctx, page.locator('.page-title'), /词汇/, '词汇页标题');
  await checkAttr(ctx, page.locator('[data-testid="sidebar"] .nav-link[aria-current="page"]'), 'href', '#/vocabulary', '侧边栏当前项高亮为词汇');
  await checkTitle(ctx, '词汇 · 晨读 CET-4 学习工作台', '词汇页文档标题');

  await page
    .locator('[data-testid="sidebar"] .nav-link')
    .filter({ hasText: /^总览$/ })
    .click();
  await page.locator('[data-testid="dashboard"]').waitFor({ state: 'visible' });
  await checkHash(ctx, '#/overview', '点击侧边栏「总览」回到 #/overview');

  await page.locator('[data-testid="module-reading"]').click();
  await page.locator('[data-testid="reading-list"]').waitFor({ state: 'visible' });
  await checkHash(ctx, '#/reading', '点击阅读模块卡片进入 #/reading');
  await checkAttr(ctx, page.locator('[data-testid="sidebar"] .nav-link[aria-current="page"]'), 'href', '#/reading', '侧边栏当前项高亮为阅读');
  await checkText(ctx, page.locator('.head-stat').nth(0), /已完成\s*2\s*\/\s*3/, '阅读列表：已完成 2 / 3');
  await checkText(ctx, page.locator('.head-stat').nth(1), /平均得分\s*3\.5\s*\/\s*5/, '阅读列表：平均得分 3.5 / 5');

  await page
    .locator('[data-testid="sidebar"] .nav-link')
    .filter({ hasText: /^总览$/ })
    .click();
  await page.locator('[data-testid="dashboard"]').waitFor({ state: 'visible' });
}

/* T02 词汇：闪卡翻面、评估、跳过 */
async function test02(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'vocabulary', 'vocabulary-page');
  const flash = page.locator('[data-testid="flashcard"]');
  const flashWord = page.locator('[data-testid="flash-word"]');
  const wordCount = page.locator('[data-testid="writing-word-count"]');

  await checkText(ctx, page.locator('.flash-position'), /第\s*11\s*\/\s*80\s*词/, '示例状态闪卡初始定位：第 11 / 80 词（v011）');
  await checkText(ctx, flashWord, /^contribute$/, '闪卡初始单词为 contribute');
  await checkText(ctx, page.locator('.flash-meta .status-pill'), /^学习中$/, 'v011 初始状态为「学习中」');
  await checkText(ctx, page.locator('.head-stat').nth(0), /今日词汇\s*8\s*\/\s*20/, '词汇页头：今日词汇 8 / 20');
  await checkText(ctx, page.locator('.head-stat').nth(1), /已掌握\s*18\s*\/\s*80/, '词汇页头：已掌握 18 / 80');
  await checkCount(ctx, page.locator('[data-testid="assess-known"]'), 0, '未翻面时不显示「认识了」');
  await checkCount(ctx, page.locator('[data-testid="assess-again"]'), 0, '未翻面时不显示「再记一次」');
  await checkVisible(ctx, page.locator('[data-testid="skip-word"]'), true, '未翻面时显示「跳过这个词」');

  await page.locator('[data-testid="flip-card"]').click();
  await checkClass(ctx, flash, 'is-flipped', true, '点击「查看释义」后闪卡翻到背面');
  await checkVisible(ctx, page.locator('[data-testid="flash-back"]'), true, '闪卡背面可见');
  await checkText(ctx, page.locator('[data-testid="flash-meaning"]'), /贡献/, '闪卡背面显示 v011 释义（贡献）');
  await checkVisible(ctx, page.locator('[data-testid="assess-known"]'), true, '翻面后显示「认识了」');
  await checkVisible(ctx, page.locator('[data-testid="assess-again"]'), true, '翻面后显示「再记一次」');

  /* 回归：点击闪卡背面空白区域也能翻回正面（pointer-events + inert 修复） */
  await page.locator('[data-testid="flash-back"]').click({ position: { x: 30, y: 40 } });
  await checkClass(ctx, flash, 'is-flipped', false, '点击闪卡背面空白区域可翻回正面（回归）');
  await checkCount(ctx, page.locator('[data-testid="assess-known"]'), 0, '背面点击翻回正面后评估按钮收起');
  await checkVisible(ctx, page.locator('[data-testid="skip-word"]'), true, '背面点击翻回后重新显示跳过');

  await page.locator('[data-testid="flip-card"]').click();
  await checkClass(ctx, flash, 'is-flipped', true, '再次翻到背面');
  await page.locator('[data-testid="flip-back"]').click();
  await checkClass(ctx, flash, 'is-flipped', false, '点击「翻回正面」后回到正面');
  await checkCount(ctx, page.locator('[data-testid="assess-known"]'), 0, '点击「翻回正面」后评估按钮收起');
  await checkVisible(ctx, page.locator('[data-testid="skip-word"]'), true, '翻回正面后重新显示跳过');

  await page.locator('[data-testid="flip-card"]').click();
  await checkClass(ctx, flash, 'is-flipped', true, '第三次翻到背面（准备评估）');
  await page.locator('[data-testid="assess-again"]').click();
  await settleText(flashWord, 'decline');
  await checkText(ctx, flashWord, /^decline$/, '点击「再记一次」后跳到下一个未掌握词 v012 decline');
  await checkText(ctx, page.locator('.flash-position'), /第\s*12\s*\/\s*80\s*词/, '评估后闪卡定位到第 12 / 80 词');
  await checkText(ctx, page.locator('.flash-meta .status-pill'), /^学习中$/, 'v012 状态为「学习中」');
  await checkClass(ctx, flash, 'is-flipped', false, '切到下一词后闪卡自动回到正面');
  await checkText(ctx, page.locator('.head-stat').nth(0), /今日词汇\s*9\s*\/\s*20/, '「再记一次」后今日词汇 +1 → 9 / 20');
  await checkText(ctx, page.locator('.head-stat').nth(1), /已掌握\s*18\s*\/\s*80/, '「再记一次」不增加已掌握数');

  await page.locator('[data-testid="flip-card"]').click();
  await checkClass(ctx, flash, 'is-flipped', true, 'v012 翻面');
  await checkText(ctx, page.locator('[data-testid="flash-meaning"]'), /下降/, 'v012 背面释义包含「下降」');
  await shot(ctx, '02-vocab-flash-back');

  await page.locator('[data-testid="assess-known"]').click();
  await settleText(flashWord, 'demand');
  await checkText(ctx, flashWord, /^demand$/, '点击「认识了」后跳到 v013 demand');
  await checkText(ctx, page.locator('.flash-position'), /第\s*13\s*\/\s*80\s*词/, '评估后闪卡定位到第 13 / 80 词');
  await checkText(ctx, page.locator('.head-stat').nth(0), /今日词汇\s*10\s*\/\s*20/, '「认识了」后今日词汇 10 / 20');
  await checkText(ctx, page.locator('.head-stat').nth(1), /已掌握\s*19\s*\/\s*80/, '「认识了」后已掌握 19 / 80');
  await checkText(ctx, page.locator('.vocab-tabs-note'), /未学\s*56\s*·\s*学习中\s*5\s*·\s*已掌握\s*19/, '词汇统计：未学 56 · 学习中 5 · 已掌握 19');

  /* 卡片本身可点击翻面（点空白/标题区域，避开朗读按钮） */
  await flash.click({ position: { x: 30, y: 40 } });
  await checkClass(ctx, flash, 'is-flipped', true, '点击卡片本身也能翻面');
  await checkVisible(ctx, page.locator('[data-testid="assess-known"]'), true, '点击卡片翻面后显示评估按钮');
  await page.locator('[data-testid="flip-back"]').click();
  await checkClass(ctx, flash, 'is-flipped', false, '翻回正面');

  await page.locator('[data-testid="skip-word"]').click();
  await settleText(flashWord, 'demonstrate');
  await checkText(ctx, flashWord, /^demonstrate$/, '点击「跳过这个词」后到 v014 demonstrate');
  await checkText(ctx, page.locator('.flash-position'), /第\s*14\s*\/\s*80\s*词/, '跳过后闪卡定位到第 14 / 80 词');
  await checkText(ctx, page.locator('.head-stat').nth(0), /今日词汇\s*10\s*\/\s*20/, '跳过不改变今日词汇计数');
  await checkCount(ctx, page.locator('[data-testid="assess-known"]'), 0, '跳过后保持正面，评估按钮隐藏');
  void wordCount;
}

/* T03 词汇：词库搜索 / 状态筛选 / 标签筛选 / 分页 / 空状态 / 闪卡复习入口 */
async function test03(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'vocabulary', 'vocabulary-page');
  await page.locator('[data-testid="vocab-tab-list"]').click();
  await page.locator('[data-testid="list-panel"]').waitFor({ state: 'visible', timeout: 5000 });

  const rows = page.locator('[data-testid^="word-row-"]');
  const meta = page.locator('.word-list-meta');
  const pagination = page.locator('.list-pagination');
  const prev = page.locator('[data-testid="list-prev"]');
  const next = page.locator('[data-testid="list-next"]');
  const search = page.locator('[data-testid="vocab-search"]');

  await checkText(ctx, meta, /共\s*80\s*个词/, '词库：共 80 个词');
  await checkCount(ctx, rows, 12, '词库第 1 页显示 12 行');
  await checkText(ctx, pagination, /1–12\s*\/\s*80\s*个词\s*·\s*第\s*1\s*\/\s*7\s*页/, '分页：1–12 / 80 · 第 1 / 7 页');
  await checkVisible(ctx, page.locator('[data-testid="word-row-v001"]'), true, '第 1 页包含 v001');
  await checkDisabled(ctx, prev, true, '第 1 页「上一页」禁用');
  await checkDisabled(ctx, next, false, '第 1 页「下一页」可用');

  await next.click();
  await checkText(ctx, pagination, /13–24\s*\/\s*80\s*个词\s*·\s*第\s*2\s*\/\s*7\s*页/, '翻到第 2 页：13–24 / 80');
  await checkVisible(ctx, page.locator('[data-testid="word-row-v013"]'), true, '第 2 页包含 v013');
  await checkCount(ctx, page.locator('[data-testid="word-row-v001"]'), 0, '第 2 页不含 v001');
  await checkDisabled(ctx, prev, false, '第 2 页「上一页」可用');
  await prev.click();
  await checkText(ctx, pagination, /1–12\s*\/\s*80\s*个词\s*·\s*第\s*1\s*\/\s*7\s*页/, '回到第 1 页');
  await checkDisabled(ctx, prev, true, '回到第 1 页后「上一页」禁用');

  /* 搜索：access 仅 v001 命中（词/例句/搭配均在 v001 内） */
  await search.fill('access');
  await checkText(ctx, meta, /共\s*1\s*个词（已筛选）/, '搜索 access：共 1 个词（已筛选）');
  await checkCount(ctx, rows, 1, '搜索 access 仅 1 行');
  await checkVisible(ctx, page.locator('[data-testid="word-row-v001"]'), true, '搜索结果包含 v001 access');
  await checkText(ctx, pagination, /1–1\s*\/\s*1\s*个词\s*·\s*第\s*1\s*\/\s*1\s*页/, '搜索后分页：1–1 / 1 · 第 1 / 1 页');
  await checkDisabled(ctx, prev, true, '单页结果「上一页」禁用');
  await checkDisabled(ctx, next, true, '单页结果「下一页」禁用');
  await page.locator('.search-clear').click();
  await checkText(ctx, meta, /共\s*80\s*个词/, '清空搜索后恢复 80 个词');
  await checkValue(ctx, search, '', '清空搜索后输入框为空');
  await checkCount(ctx, rows, 12, '清空搜索后恢复 12 行');

  /* 状态筛选：已掌握 19（示例 18 + v012） */
  const filterMastered = page.locator('[data-testid="filter-mastered"]');
  await checkText(ctx, filterMastered, /已掌握\s*19/, '状态筛选计数：已掌握 19');
  await checkText(ctx, page.locator('[data-testid="filter-unseen"]'), /未学\s*56/, '状态筛选计数：未学 56');
  await checkText(ctx, page.locator('[data-testid="filter-learning"]'), /学习中\s*5/, '状态筛选计数：学习中 5');
  await filterMastered.click();
  await checkText(ctx, meta, /共\s*19\s*个词（已筛选）/, '筛选已掌握：共 19 个词（已筛选）');
  await checkText(ctx, pagination, /1–12\s*\/\s*19\s*个词\s*·\s*第\s*1\s*\/\s*2\s*页/, '筛选已掌握分页：1–12 / 19 · 第 1 / 2 页');
  await checkCount(ctx, rows, 12, '筛选已掌握第 1 页 12 行');
  await checkText(ctx, page.locator('[data-testid="word-row-v001"]'), /已掌握/, 'v001 在已掌握筛选中且状态为已掌握');
  await checkVisible(ctx, page.locator('[data-testid="word-row-v012"]'), true, '刚掌握的 v012 出现在已掌握筛选第 1 页');
  await checkCount(ctx, page.locator('[data-testid="word-row-v011"]'), 0, '学习中 v011 不出现在已掌握筛选');
  const masteredStatuses = (
    await page.locator('.word-row .word-cell--status .status-pill').allInnerTexts()
  ).map(norm);
  ctx.check(
    masteredStatuses.length === 12 && masteredStatuses.every((text) => text === '已掌握'),
    `已掌握筛选第 1 页 12 行状态均为「已掌握」（实际 ${masteredStatuses.join(',')}）`,
  );
  await shot(ctx, '03-vocab-list-mastered');
  await next.click();
  await checkText(ctx, pagination, /13–19\s*\/\s*19\s*个词\s*·\s*第\s*2\s*\/\s*2\s*页/, '筛选已掌握第 2 页：13–19 / 19');
  await checkCount(ctx, rows, 7, '筛选已掌握第 2 页 7 行');
  await checkVisible(ctx, page.locator('[data-testid="word-row-v023"]'), true, '第 2 页包含 v023');
  await checkDisabled(ctx, next, true, '筛选结果最后一页「下一页」禁用');
  await prev.click();
  await checkText(ctx, pagination, /1–12\s*\/\s*19\s*个词\s*·\s*第\s*1\s*\/\s*2\s*页/, '回到已掌握筛选第 1 页');
  await page.locator('[data-testid="filter-all"]').click();
  await checkText(ctx, meta, /共\s*80\s*个词/, '切回「全部」恢复 80 个词');

  /* 标签筛选：高频 30 / 易混 8 / 清除筛选 */
  const tagFilter = page.locator('[data-testid="tag-filter"]');
  await tagFilter.selectOption('高频');
  await checkText(ctx, meta, /共\s*30\s*个词（已筛选）/, '标签筛选高频：共 30 个词');
  await checkText(ctx, pagination, /1–12\s*\/\s*30\s*个词\s*·\s*第\s*1\s*\/\s*3\s*页/, '高频筛选分页：1–12 / 30 · 第 1 / 3 页');
  const hotTags = (
    await page.locator('.word-row .word-cell--tag .tag').allInnerTexts()
  ).map(norm);
  ctx.check(
    hotTags.length === 12 && hotTags.every((text) => text === '高频'),
    `高频筛选第 1 页 12 行标签均为「高频」（实际 ${hotTags.join(',')}）`,
  );
  await tagFilter.selectOption('易混');
  await checkText(ctx, meta, /共\s*8\s*个词（已筛选）/, '标签筛选易混：共 8 个词');
  await checkText(ctx, pagination, /1–8\s*\/\s*8\s*个词\s*·\s*第\s*1\s*\/\s*1\s*页/, '易混筛选分页：1–8 / 8 · 第 1 / 1 页');
  await checkCount(ctx, rows, 8, '易混筛选显示 8 行');
  const confTags = (
    await page.locator('.word-row .word-cell--tag .tag').allInnerTexts()
  ).map(norm);
  ctx.check(
    confTags.length === 8 && confTags.every((text) => text === '易混'),
    `易混筛选 8 行标签均为「易混」（实际 ${confTags.join(',')}）`,
  );
  await checkDisabled(ctx, next, true, '易混筛选单页时「下一页」禁用');
  await page.locator('.word-list-meta .text-link').click();
  await checkText(ctx, meta, /共\s*80\s*个词/, '点击「清除筛选」恢复 80 个词');
  await checkValue(ctx, tagFilter, 'all', '清除筛选后标签下拉回到全部');

  /* 空状态 */
  await search.fill('zzzznotaword');
  await page.locator('.empty-state').waitFor({ state: 'visible', timeout: 5000 });
  await checkText(ctx, meta, /共\s*0\s*个词（已筛选）/, '无结果时：共 0 个词（已筛选）');
  await checkCount(ctx, rows, 0, '无结果时不渲染单词行');
  await checkText(ctx, page.locator('.empty-state'), /没有找到匹配的单词/, '空状态文案：没有找到匹配的单词');
  await shot(ctx, '04-vocab-empty-state');
  await page.locator('.empty-state .btn').click();
  await checkText(ctx, meta, /共\s*80\s*个词/, '空状态点击「清除筛选」恢复 80 个词');
  await checkValue(ctx, search, '', '空状态清除后搜索框为空');
  await checkCount(ctx, rows, 12, '空状态清除后恢复 12 行');

  /* 词库「闪卡复习」入口 */
  await page.locator('[data-testid="review-v001"]').click();
  await page.locator('[data-testid="flash-panel"]').waitFor({ state: 'visible', timeout: 5000 });
  await settleText(page.locator('[data-testid="flash-word"]'), 'access');
  await checkText(ctx, page.locator('[data-testid="flash-word"]'), /^access$/, '词库点击「闪卡复习」进入 v001 access 闪卡');
  await checkText(ctx, page.locator('.flash-position'), /第\s*1\s*\/\s*80\s*词/, '闪卡定位到第 1 / 80 词');
  await checkAttr(ctx, page.locator('[data-testid="vocab-tab-cards"]'), 'aria-pressed', 'true', '切回闪卡学习标签');
  await checkCount(ctx, page.locator('.flashcard.is-flipped'), 0, '从词库进入闪卡时保持正面');
  await checkText(ctx, page.locator('.flash-meta .status-pill'), /^已掌握$/, 'v001 状态为已掌握');
}

/* T04 词汇：自测（10 题、反馈、结果、重测、退出） */
async function test04(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'vocabulary', 'vocabulary-page');
  await page.locator('[data-testid="vocab-tab-quiz"]').click();
  await page.locator('[data-testid="quiz-intro"]').waitFor({ state: 'visible', timeout: 5000 });
  await checkText(ctx, page.locator('[data-testid="quiz-intro"]'), /10 词小测/, '自测引导页文案');
  await checkCount(ctx, page.locator('[data-testid="quiz-panel"]'), 1, '自测面板出现');

  await page.locator('[data-testid="quiz-start"]').click();
  await page.locator('[data-testid="quiz-option-0"]').waitFor({ state: 'visible', timeout: 5000 });

  let correctCount = 0;
  const counter = page.locator('.quiz-counter');
  for (let i = 0; i < 10; i += 1) {
    await checkText(ctx, counter, new RegExp(`第\\s*${i + 1}\\s*\\/\\s*10\\s*题`), `自测进度第 ${i + 1} / 10 题`);
    await checkCount(ctx, page.locator('[data-testid^="quiz-option-"]'), 4, `自测第 ${i + 1} 题四个选项`);
    await page.locator('[data-testid="quiz-option-0"]').click();
    await page.locator('[data-testid="quiz-feedback"]').waitFor({ state: 'visible', timeout: 4000 });
    const feedback = norm(await page.locator('[data-testid="quiz-feedback"]').innerText());
    const answeredCorrectly = feedback.startsWith('答对了');
    if (answeredCorrectly) correctCount += 1;
    ctx.check(
      answeredCorrectly || feedback.startsWith('差一点'),
      `自测第 ${i + 1} 题即时反馈可识别（实际开头「${feedback.slice(0, 16)}」）`,
    );
    await checkDisabled(ctx, page.locator('[data-testid="quiz-option-0"]'), true, `自测第 ${i + 1} 题作答后选项禁用`);
    await page.locator('[data-testid="quiz-next"]').click();
    if (i < 9) {
      await page.waitForFunction(
        (expected) => {
          const el = document.querySelector('.quiz-counter');
          return !!el && new RegExp(`第\\s*${expected}\\s*\\/\\s*10\\s*题`).test(el.textContent ?? '');
        },
        i + 2,
        { timeout: 6000 },
      );
    }
  }
  await page.locator('[data-testid="quiz-result"]').waitFor({ state: 'visible', timeout: 6000 });
  await checkToast(ctx, `自测完成 · ${correctCount} / 10 正确`, '自测完成 toast 分数与作答一致');

  const scoreStrong = norm(await page.locator('.quiz-result-score strong').innerText());
  ctx.check(
    scoreStrong === String(correctCount),
    `自测结果分数与过程统计一致：期望 ${correctCount}，实际 ${scoreStrong}`,
  );
  await checkText(ctx, page.locator('.quiz-result-score'), new RegExp(`${correctCount}\\s*\\/\\s*10`), '自测结果展示「得分 / 10」');
  await checkText(
    ctx,
    page.locator('.quiz-result-score'),
    new RegExp(`本轮正确率\\s*${Math.round((correctCount / 10) * 100)}%`),
    '自测结果正确率与得分一致',
  );
  const missed = 10 - correctCount;
  await checkCount(ctx, page.locator('.quiz-missed-item'), missed, `自测结果错词回顾数量 = ${missed}`);
  if (missed === 0) {
    await checkText(ctx, page.locator('.quiz-result-note'), /全部答对/, '全对时结果说明');
  } else {
    await checkText(ctx, page.locator('.quiz-result-note'), new RegExp(`有\\s*${missed}\\s*个词值得再看一眼`), '有错词时结果说明');
  }
  const expectedHeading =
    correctCount >= 9 ? '词汇手感正热！' : correctCount >= 7 ? '不错，再巩固一下就更稳。' : '别急，多翻几遍就熟了。';
  await checkText(ctx, page.locator('.quiz-result-head'), expectedHeading, '自测结果标题与分数档位一致');
  await shot(ctx, '05-vocab-quiz-result');

  /* 再测一次：重新随机出题，回到第 1 题 */
  await page.locator('[data-testid="quiz-restart"]').click();
  await page.locator('[data-testid="quiz-option-0"]').waitFor({ state: 'visible', timeout: 5000 });
  await checkCount(ctx, page.locator('[data-testid="quiz-result"]'), 0, '「再测一次」后结果页隐藏');
  await checkText(ctx, counter, /第\s*1\s*\/\s*10\s*题/, '「再测一次」后回到第 1 / 10 题');
  await page.locator('.quiz-topline .text-link').click();
  await page.locator('[data-testid="flash-panel"]').waitFor({ state: 'visible', timeout: 5000 });
  await checkAttr(ctx, page.locator('[data-testid="vocab-tab-cards"]'), 'aria-pressed', 'true', '退出自测后回到闪卡标签');
  await checkVisible(ctx, page.locator('[data-testid="flashcard"]'), true, '退出自测后显示闪卡');
  await checkText(ctx, page.locator('[data-testid="flash-word"]'), /[A-Za-z]{3,}/, '退出自测后闪卡有单词内容');
}

/* T05 听力：列表状态 → l3 播放/原文/作答/提交/解析/最佳分/重做 */
async function test05(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'listening', 'listening-list');

  await checkText(ctx, page.locator('.head-stat').nth(0), /已听篇数\s*2\s*\/\s*3/, '听力列表：已听篇数 2 / 3');
  await checkText(ctx, page.locator('.head-stat').nth(1), /平均正确率\s*86%/, '听力列表：平均正确率 86%');
  await checkText(ctx, page.locator('[data-testid="listening-card-l1"]'), /已完成/, 'l1 已完成');
  await checkText(ctx, page.locator('[data-testid="listening-card-l1"]'), /最佳\s*3\s*\/\s*3/, 'l1 最佳 3 / 3');
  await checkText(ctx, page.locator('[data-testid="listening-card-l2"]'), /已完成/, 'l2 已完成');
  await checkText(ctx, page.locator('[data-testid="listening-card-l2"]'), /最佳\s*3\s*\/\s*4/, 'l2 最佳 3 / 4');
  await checkText(ctx, page.locator('[data-testid="listening-card-l3"]'), /开始精听/, 'l3 初始状态为「开始精听」');
  await checkCount(ctx, page.locator('[data-testid="listening-card-l3"] .done-badge'), 0, 'l3 初始无已完成标记');
  await checkCount(ctx, page.locator('.listening-row.is-done'), 2, '听力列表已完成 2 篇');

  await page.locator('[data-testid="listening-card-l3"]').click();
  await page.locator('[data-testid="listening-practice"]').waitFor({ state: 'visible', timeout: 6000 });
  await checkHash(ctx, '#/listening/l3', '进入 l3 练习路由 #/listening/l3');
  await checkText(ctx, page.locator('.listen-title'), /^The Hidden Cost of Checking Your Phone$/, 'l3 标题正确');
  await checkText(ctx, page.locator('.practice-topmeta'), /听力篇章/, 'l3 类型为听力篇章');
  await checkCount(ctx, page.locator('.best-pill'), 0, 'l3 未完成时无历史最佳');

  /* TTS：只验证点击不报错、状态合法、原文可作兜底；不要求真正出声 */
  const play = page.locator('[data-testid="listen-play"]');
  await play.click();
  await page.waitForTimeout(900);
  const playLabel = await play.getAttribute('aria-label');
  const playerStatus = norm(await page.locator('.listen-player-status').innerText());
  ctx.note(`无头环境 TTS 探测：播放按钮 aria-label="${playLabel}"，播放器状态="${playerStatus}"`);
  ctx.check(
    ['播放听力', '暂停播放', '继续播放'].includes(playLabel ?? ''),
    `点击「播放」后播放按钮状态合法（实际 aria-label="${playLabel}"）`,
  );
  const speechNoteVisible = await page
    .locator('.speech-note')
    .first()
    .isVisible()
    .catch(() => false);
  if (speechNoteVisible) {
    const noteText = norm(await page.locator('.speech-note').first().innerText());
    ctx.note(`TTS 不可用兜底提示出现：${noteText}`);
    await checkText(ctx, page.locator('.speech-note'), /原文/, 'TTS 不可用时提示已展开原文');
  }
  if (playLabel === '暂停播放') {
    await play.click();
    await page.waitForTimeout(250);
  }

  const toggleScript = page.locator('[data-testid="toggle-script"]');
  const toggleBefore = norm(await toggleScript.innerText());
  if (toggleBefore.includes('显示原文')) await toggleScript.click();
  await page.locator('.listen-transcript').waitFor({ state: 'visible', timeout: 5000 });
  await checkText(ctx, page.locator('.listen-transcript'), /听力原文/, '原文区标题「听力原文」');
  await checkCount(ctx, page.locator('.script-line'), 12, 'l3 原文共 12 句');
  await checkText(ctx, page.locator('.script-line').first(), /Good morning, everyone\.\s*Today I'd like to talk about/, '原文首句内容正确');
  await checkText(ctx, toggleScript, /隐藏原文/, '展开原文后按钮变为「隐藏原文」');
  await toggleScript.click();
  await checkCount(ctx, page.locator('.listen-transcript'), 0, '点击「隐藏原文」后原文收起');
  await checkText(ctx, toggleScript, /显示原文/, '收起后按钮变为「显示原文」');
  await toggleScript.click();
  await page.locator('.listen-transcript').waitFor({ state: 'visible', timeout: 5000 });

  /* 作答：l3 正确答案索引 q1=2(C) q2=1(B) q3=3(D) q4=0(A) */
  const submit = page.locator('[data-testid="submit-listening"]');
  const correctPicks = [
    ['l3-q1', 2],
    ['l3-q2', 1],
    ['l3-q3', 3],
    ['l3-q4', 0],
  ];
  await checkDisabled(ctx, submit, true, '听力未作答时提交按钮禁用');
  for (let i = 0; i < correctPicks.length; i += 1) {
    const [qid, answerIndex] = correctPicks[i];
    await page.locator(`[data-testid="option-${qid}-${answerIndex}"]`).click();
    await checkText(ctx, page.locator('.question-count'), new RegExp(`${i + 1}\\s*\\/\\s*4\\s*已作答`), `听力已作答 ${i + 1} / 4`);
    if (i < correctPicks.length - 1) {
      await checkDisabled(ctx, submit, true, `听力仅作答 ${i + 1} / 4 时提交仍禁用`);
    }
  }
  await checkDisabled(ctx, submit, false, '听力 4 题全部作答后提交按钮可用');
  await checkAttr(ctx, page.locator('[data-testid="option-l3-q1-2"]'), 'aria-pressed', 'true', '已选选项 aria-pressed=true');

  await submit.click();
  await page.locator('[data-testid="listening-result"]').waitFor({ state: 'visible', timeout: 6000 });
  await checkToast(ctx, '听力完成 · 4 / 4 题', '听力完成 toast 分数');
  await checkText(ctx, page.locator('[data-testid="listening-result"]'), /答对\s*4\s*\/\s*4\s*题/, 'l3 提交结果：答对 4 / 4 题');
  await checkClass(ctx, page.locator('[data-testid="listening-result"]'), 'is-perfect', true, '全对结果横幅样式 is-perfect');
  await checkText(ctx, page.locator('.best-pill'), /历史最佳\s*4\s*\/\s*4/, '提交后显示历史最佳 4 / 4');
  await checkCount(ctx, page.locator('[data-testid^="explanation-l3-q"]'), 4, 'l3 提交后展示 4 条解析');
  const okTags = (await page.locator('.question-explanation .explanation-tag').allInnerTexts()).map(norm);
  ctx.check(
    okTags.length === 4 && okTags.every((text) => text === '答对了'),
    `l3 全对时 4 条解析均标记「答对了」（实际 ${okTags.join(',')}）`,
  );
  await checkCount(ctx, page.locator('.question-card.is-correct'), 4, 'l3 全对时 4 题卡片标记 is-correct');
  await checkCount(ctx, page.locator('.question-status--ok'), 4, 'l3 全对时 4 个正确图标');
  await checkDisabled(ctx, page.locator('[data-testid="option-l3-q1-2"]'), true, '提交后选项锁定');
  await checkVisible(ctx, page.locator('[data-testid="retake-listening"]'), true, '提交后显示「再听一遍」');
  await checkVisible(ctx, page.locator('[data-testid="next-listening"]'), true, '提交后显示「下一篇听力」');
  await shot(ctx, '06-listening-l3-submitted');

  /* 重做：先重置，再故意全错，验证最佳分保留且解析标出正确答案 */
  await page.locator('[data-testid="retake-listening"]').click();
  await page.locator('[data-testid="listening-result"]').waitFor({ state: 'hidden', timeout: 5000 });
  await checkText(ctx, page.locator('.question-count'), /0\s*\/\s*4\s*已作答/, '「再听一遍」后作答计数归零');
  await checkDisabled(ctx, page.locator('[data-testid="submit-listening"]'), true, '「再听一遍」后提交按钮禁用');
  await checkText(ctx, page.locator('.best-pill'), /历史最佳\s*4\s*\/\s*4/, '重做时顶部仍显示历史最佳 4 / 4');

  const wrongPicks = [
    ['l3-q1', 0],
    ['l3-q2', 0],
    ['l3-q3', 0],
    ['l3-q4', 1],
  ];
  for (const [qid, pick] of wrongPicks) {
    await page.locator(`[data-testid="option-${qid}-${pick}"]`).click();
  }
  await checkDisabled(ctx, page.locator('[data-testid="submit-listening"]'), false, '重做全答后提交按钮可用');
  await page.locator('[data-testid="submit-listening"]').click();
  await page.locator('[data-testid="listening-result"]').waitFor({ state: 'visible', timeout: 6000 });
  await checkText(ctx, page.locator('[data-testid="listening-result"]'), /答对\s*0\s*\/\s*4\s*题/, '重做全错：本次答对 0 / 4 题');
  await checkText(ctx, page.locator('.best-pill'), /历史最佳\s*4\s*\/\s*4/, '重做低分后历史最佳仍保留 4 / 4');
  await checkClass(ctx, page.locator('[data-testid="question-l3-q1"]'), 'is-wrong', true, '重做错题卡片标记 is-wrong');
  await checkClass(ctx, page.locator('[data-testid="option-l3-q1-0"]'), 'is-wrong', true, '重做错选选项标记 is-wrong');
  await checkClass(ctx, page.locator('[data-testid="option-l3-q1-2"]'), 'is-answer', true, '重做后正确选项仍标记 is-answer');
  const answerKey = [
    ['l3-q1', 'C'],
    ['l3-q2', 'B'],
    ['l3-q3', 'D'],
    ['l3-q4', 'A'],
  ];
  for (const [qid, letter] of answerKey) {
    await checkText(ctx, page.locator(`[data-testid="explanation-${qid}"]`), new RegExp(`正确答案\\s*${letter}`), `听力 ${qid} 错题解析标出正确答案 ${letter}`);
  }
  await shot(ctx, '07-listening-l3-best-retained');

  await page.locator('a.back-link').click();
  await page.locator('[data-testid="listening-list"]').waitFor({ state: 'visible', timeout: 5000 });
  await checkHash(ctx, '#/listening', '返回听力列表');
  await checkText(ctx, page.locator('[data-testid="listening-card-l3"]'), /已完成/, '返回列表后 l3 标记已完成');
  await checkText(ctx, page.locator('[data-testid="listening-card-l3"]'), /最佳\s*4\s*\/\s*4/, '返回列表后 l3 显示最佳 4 / 4');
  await checkText(ctx, page.locator('.head-stat').nth(0), /已听篇数\s*3\s*\/\s*3/, '听力列表：已听篇数 3 / 3');
  await checkText(ctx, page.locator('.head-stat').nth(1), /平均正确率\s*91%/, '听力列表：平均正确率 91%（(3+3+4)/(3+4+4)）');
}

/* T06 阅读：列表状态 → r3 作答/提交/解析/最佳分/重试（低分） */
async function test06(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'reading', 'reading-list');

  await checkText(ctx, page.locator('.head-stat').nth(0), /已完成\s*2\s*\/\s*3/, '阅读列表：已完成 2 / 3');
  await checkText(ctx, page.locator('.head-stat').nth(1), /平均得分\s*3\.5\s*\/\s*5/, '阅读列表：平均得分 3.5 / 5');
  await checkText(ctx, page.locator('[data-testid="reading-card-r1"]'), /最佳\s*4\s*\/\s*5\s*题/, 'r1 最佳 4 / 5 题');
  await checkText(ctx, page.locator('[data-testid="reading-card-r2"]'), /最佳\s*3\s*\/\s*5\s*题/, 'r2 最佳 3 / 5 题');
  await checkText(ctx, page.locator('[data-testid="reading-card-r3"]'), /还没开始/, 'r3 初始状态为「还没开始」');

  await page.locator('[data-testid="reading-card-r3"]').click();
  await page.locator('[data-testid="reading-practice"]').waitFor({ state: 'visible', timeout: 6000 });
  await checkHash(ctx, '#/reading/r3', '进入 r3 练习路由 #/reading/r3');
  await checkText(ctx, page.locator('.read-title'), /^The Second Life of Broken Things$/, 'r3 标题正确');
  await checkCount(ctx, page.locator('.read-body p'), 6, 'r3 正文 6 段');
  await checkCount(ctx, page.locator('.best-pill'), 0, 'r3 未完成时无历史最佳');
  await checkText(ctx, page.locator('[data-testid="reading-timer"]'), /阅读用时\s*\d{2}:\d{2}/, '阅读计时器显示「阅读用时」');

  const submit = page.locator('[data-testid="submit-reading"]');
  const correctPicks = [
    ['r3-q1', 3],
    ['r3-q2', 1],
    ['r3-q3', 2],
    ['r3-q4', 0],
    ['r3-q5', 1],
  ];
  await checkDisabled(ctx, submit, true, '阅读未作答时提交按钮禁用');
  for (let i = 0; i < correctPicks.length; i += 1) {
    const [qid, answerIndex] = correctPicks[i];
    await page.locator(`[data-testid="option-${qid}-${answerIndex}"]`).click();
    await checkText(ctx, page.locator('.question-count'), new RegExp(`${i + 1}\\s*\\/\\s*5\\s*已作答`), `阅读已作答 ${i + 1} / 5`);
    if (i < correctPicks.length - 1) {
      await checkDisabled(ctx, submit, true, `阅读仅作答 ${i + 1} / 5 时提交仍禁用`);
    }
  }
  await checkDisabled(ctx, submit, false, '阅读 5 题全部作答后提交按钮可用');
  await submit.click();
  await page.locator('[data-testid="reading-result"]').waitFor({ state: 'visible', timeout: 6000 });
  await checkToast(ctx, '阅读完成 · 5 / 5 题', '阅读完成 toast 分数');
  await checkText(ctx, page.locator('[data-testid="reading-result"]'), /答对\s*5\s*\/\s*5\s*题/, 'r3 提交结果：答对 5 / 5 题');
  await checkClass(ctx, page.locator('[data-testid="reading-result"]'), 'is-perfect', true, '全对结果横幅样式 is-perfect');
  await checkText(ctx, page.locator('[data-testid="reading-timer"]'), /本次用时\s*\d{2}:\d{2}/, '提交后计时器切换为「本次用时」');
  await checkText(ctx, page.locator('.best-pill'), /历史最佳\s*5\s*\/\s*5/, '提交后显示历史最佳 5 / 5');
  await checkCount(ctx, page.locator('[data-testid^="explanation-r3-q"]'), 5, 'r3 提交后展示 5 条解析');
  const okTags = (await page.locator('.question-explanation .explanation-tag').allInnerTexts()).map(norm);
  ctx.check(
    okTags.length === 5 && okTags.every((text) => text === '答对了'),
    `r3 全对时 5 条解析均标记「答对了」（实际 ${okTags.join(',')}）`,
  );
  await checkCount(ctx, page.locator('.question-card.is-correct'), 5, 'r3 全对时 5 题卡片标记 is-correct');
  await checkCount(ctx, page.locator('.question-status--ok'), 5, 'r3 全对时 5 个正确图标');
  await checkDisabled(ctx, page.locator('[data-testid="option-r3-q1-3"]'), true, '提交后选项锁定');
  await checkVisible(ctx, page.locator('[data-testid="retake-reading"]'), true, '提交后显示「再读一遍」');
  await checkVisible(ctx, page.locator('[data-testid="next-reading"]'), true, '提交后显示「下一篇阅读」');
  await shot(ctx, '08-reading-r3-submitted');

  /* 重试（再读一遍）：故意全错，验证最佳分保留、正确答案标出 */
  await page.locator('[data-testid="retake-reading"]').click();
  await page.locator('[data-testid="reading-result"]').waitFor({ state: 'hidden', timeout: 5000 });
  await checkText(ctx, page.locator('.question-count'), /0\s*\/\s*5\s*已作答/, '「再读一遍」后作答计数归零');
  await checkDisabled(ctx, page.locator('[data-testid="submit-reading"]'), true, '「再读一遍」后提交按钮禁用');
  await checkText(ctx, page.locator('.best-pill'), /历史最佳\s*5\s*\/\s*5/, '重做时顶部仍显示历史最佳 5 / 5');

  const wrongPicks = [
    ['r3-q1', 0],
    ['r3-q2', 0],
    ['r3-q3', 0],
    ['r3-q4', 1],
    ['r3-q5', 0],
  ];
  for (const [qid, pick] of wrongPicks) {
    await page.locator(`[data-testid="option-${qid}-${pick}"]`).click();
  }
  await checkDisabled(ctx, page.locator('[data-testid="submit-reading"]'), false, '重做全答后提交按钮可用');
  await page.locator('[data-testid="submit-reading"]').click();
  await page.locator('[data-testid="reading-result"]').waitFor({ state: 'visible', timeout: 6000 });
  await checkText(ctx, page.locator('[data-testid="reading-result"]'), /答对\s*0\s*\/\s*5\s*题/, '重做全错：本次答对 0 / 5 题');
  await checkText(ctx, page.locator('.best-pill'), /历史最佳\s*5\s*\/\s*5/, '重做低分后历史最佳仍保留 5 / 5');
  await checkClass(ctx, page.locator('[data-testid="question-r3-q1"]'), 'is-wrong', true, '重做错题卡片标记 is-wrong');
  await checkClass(ctx, page.locator('[data-testid="option-r3-q1-0"]'), 'is-wrong', true, '重做错选选项标记 is-wrong');
  await checkClass(ctx, page.locator('[data-testid="option-r3-q1-3"]'), 'is-answer', true, '重做后正确选项仍标记 is-answer');
  const answerKey = [
    ['r3-q1', 'D'],
    ['r3-q2', 'B'],
    ['r3-q3', 'C'],
    ['r3-q4', 'A'],
    ['r3-q5', 'B'],
  ];
  for (const [qid, letter] of answerKey) {
    await checkText(ctx, page.locator(`[data-testid="explanation-${qid}"]`), new RegExp(`正确答案\\s*${letter}`), `阅读 ${qid} 错题解析标出正确答案 ${letter}`);
  }
  const wrongTags = (await page.locator('.question-explanation .explanation-tag').allInnerTexts()).map(norm);
  ctx.check(
    wrongTags.length === 5 && wrongTags.every((text) => text === '再想一想'),
    `r3 全错时 5 条解析均标记「再想一想」（实际 ${wrongTags.join(',')}）`,
  );
  await shot(ctx, '09-reading-r3-best-retained');

  await page.locator('a.back-link').click();
  await page.locator('[data-testid="reading-list"]').waitFor({ state: 'visible', timeout: 5000 });
  await checkHash(ctx, '#/reading', '返回阅读列表');
  await checkText(ctx, page.locator('[data-testid="reading-card-r3"]'), /已完成/, '返回列表后 r3 标记已完成');
  await checkText(ctx, page.locator('[data-testid="reading-card-r3"]'), /最佳\s*5\s*\/\s*5\s*题/, '返回列表后 r3 显示最佳 5 / 5 题（保留最高分）');
  await checkText(ctx, page.locator('.head-stat').nth(0), /已完成\s*3\s*\/\s*3/, '阅读列表：已完成 3 / 3');
  await checkText(ctx, page.locator('.head-stat').nth(1), /平均得分\s*4\.0\s*\/\s*5/, '阅读列表：平均得分 4.0 / 5（(4+3+5)/3）');
}

/* T07 写作 w1：词数不足拦截、≥80 提交、范文切换、草稿/完成持久化、w2 草稿持久化 */
async function test07(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'writing', 'writing-page');
  const editor = page.locator('[data-testid="writing-editor"]');
  const wordCount = page.locator('[data-testid="writing-word-count"]');
  const submit = page.locator('[data-testid="submit-writing"]');
  const done = page.locator('[data-testid="writing-done"]');
  const sample = page.locator('[data-testid="sample-essay"]');
  const toggleSample = page.locator('[data-testid="toggle-sample"]');

  await checkText(ctx, page.locator('.write-prompt-title'), /大学生是否应该做兼职/, '写作默认题目为 w1「大学生是否应该做兼职」');
  await checkAttr(ctx, page.locator('[data-testid="writing-tab-w1"]'), 'aria-current', 'page', 'w1 标签为当前页');
  await checkValue(ctx, editor, '', 'w1 初始草稿为空');
  await checkText(ctx, wordCount, /^0\s*词$/, 'w1 初始词数 0 词');
  await checkDisabled(ctx, submit, true, '写作 0 词时提交按钮禁用');
  await checkCount(ctx, done, 0, '写作未完成时无完成横幅');
  await checkCount(ctx, sample, 0, '范文默认收起');
  await checkText(ctx, page.locator('.head-stat').nth(0), /已完成\s*0\s*\/\s*3/, '写作页头：已完成 0 / 3');

  /* 不足 80 词：按钮禁用、无完成状态、草稿已保存 */
  await editor.fill(ESSAY_SHORT);
  await checkText(ctx, wordCount, new RegExp(`^${W_SHORT}\\s*词$`), `不足 80 词：词数显示 ${W_SHORT} 词`);
  await checkText(ctx, page.locator('.word-goal'), new RegExp(`还差\\s*${80 - W_SHORT}\\s*词`), `词数提示还差 ${80 - W_SHORT} 词`);
  await checkDisabled(ctx, submit, true, `写作 ${W_SHORT} 词（<80）时提交按钮禁用`);
  await checkCount(ctx, done, 0, '词数不足时没有完成横幅');
  await checkText(ctx, page.locator('.write-autosave'), /草稿已自动保存/, '输入后显示「草稿已自动保存」');
  await page.waitForTimeout(200);
  await checkState(
    ctx,
    (state) =>
      state?.writingDrafts?.w1?.text === ESSAY_SHORT &&
      state?.writingDrafts?.w1?.completed === false,
    '不足 80 词时草稿已写入 localStorage 且 completed=false',
  );

  /* 写满 126 词（落在建议 120–180 区间）：可提交 */
  await editor.fill(ESSAY_LONG);
  await checkText(ctx, wordCount, new RegExp(`^${W_LONG}\\s*词$`), `达到字数：词数显示 ${W_LONG} 词`);
  await checkText(ctx, page.locator('.word-goal'), /建议\s*120–180\s*词/, '词数提示显示建议 120–180 词');
  const goalText = norm(await page.locator('.word-goal').innerText());
  ctx.check(!goalText.includes('还差'), `写作 ${W_LONG} 词时不再提示「还差」`);
  await checkDisabled(ctx, submit, false, `写作 ${W_LONG} 词时提交按钮可用`);
  await submit.click();
  await checkToast(ctx, '写作已完成，并记入今日学习记录。', '写作提交 toast');
  await done.waitFor({ state: 'visible', timeout: 5000 });
  await checkText(ctx, done, /这篇写作已完成/, '提交后出现完成横幅');
  await checkText(ctx, page.locator('.head-stat').nth(0), /已完成\s*1\s*\/\s*3/, '提交后写作页头：已完成 1 / 3');
  await checkCount(ctx, page.locator('[data-testid="writing-tab-w1"] .prompt-tab-done'), 1, 'w1 标签出现已完成标记');
  await checkText(ctx, submit, /更新完成记录/, '完成后按钮文案变为「更新完成记录」');
  await checkText(ctx, page.locator('.write-editor-meta .timer-pill'), /已完成/, '完成后计时标签显示「已完成」');
  await checkClass(ctx, page.locator('[data-testid="writing-tab-w1"]'), 'is-done', true, 'w1 标签样式 is-done');
  await page.waitForTimeout(200);
  await checkState(
    ctx,
    (state) =>
      state?.writingDrafts?.w1?.completed === true &&
      state?.writingDrafts?.w1?.text === ESSAY_LONG,
    '提交后 localStorage 记录 w1 completed=true 且正文为 126 词',
  );

  /* 范文切换 */
  await toggleSample.click();
  await sample.waitFor({ state: 'visible', timeout: 5000 });
  await checkText(ctx, sample, /参考范文/, '展开后显示「参考范文」');
  await checkText(ctx, sample, /part-time jobs/, '范文正文包含 w1 主题表达');
  const sampleParas = await page.locator('[data-testid="sample-essay"] .sample-body p').count();
  ctx.check(sampleParas >= 3, `范文段落数 >= 3（实际 ${sampleParas}）`);
  await checkText(ctx, page.locator('.sample-wordcount'), /^\d+\s*词$/, '范文显示词数');
  await checkText(ctx, toggleSample, /收起范文/, '展开范文后按钮变为「收起范文」');
  await toggleSample.click();
  await checkCount(ctx, sample, 0, '再次点击后范文收起');
  await checkText(ctx, toggleSample, /参考范文/, '收起后按钮恢复「参考范文」');
  await toggleSample.click();
  await sample.waitFor({ state: 'visible', timeout: 5000 });
  await shot(ctx, '10-writing-w1-done');

  /* 刷新：草稿、词数、完成状态、范文收起状态 */
  await reloadPage(ctx, 'writing-page');
  await checkValue(ctx, editor, ESSAY_LONG, '刷新后 w1 草稿正文保留');
  await checkText(ctx, wordCount, new RegExp(`^${W_LONG}\\s*词$`), '刷新后 w1 词数仍为 126 词');
  await checkVisible(ctx, done, true, '刷新后完成横幅保留');
  await checkCount(ctx, sample, 0, '刷新后范文恢复收起');
  await checkText(ctx, page.locator('.head-stat').nth(0), /已完成\s*1\s*\/\s*3/, '刷新后写作页头仍为已完成 1 / 3');
  await checkCount(ctx, page.locator('[data-testid="writing-tab-w1"] .prompt-tab-done'), 1, '刷新后 w1 标签仍显示已完成');
  await checkText(ctx, submit, /更新完成记录/, '刷新后按钮仍为「更新完成记录」');

  /* w2 仅草稿（不提交）：验证草稿单独持久化 */
  await page.locator('[data-testid="writing-tab-w2"]').click();
  await settleText(page.locator('.write-prompt-title'), '邀请外国朋友参加中秋文化节');
  await checkHash(ctx, '#/writing/w2', '点击 w2 标签进入 #/writing/w2');
  await checkText(ctx, page.locator('.write-prompt-title'), /邀请外国朋友参加中秋文化节/, 'w2 题目正确');
  await checkValue(ctx, editor, '', 'w2 初始草稿为空');
  await editor.fill(ESSAY_ONE);
  await checkText(ctx, wordCount, new RegExp(`^${W_ONE}\\s*词$`), `w2 草稿词数 ${W_ONE} 词`);
  await checkDisabled(ctx, submit, true, `w2 仅 ${W_ONE} 词时提交禁用`);
  await checkCount(ctx, done, 0, 'w2 未提交时无完成横幅');
  await checkCount(ctx, page.locator('[data-testid="writing-tab-w2"] .prompt-tab-done'), 0, 'w2 标签无已完成标记');
  await page.waitForTimeout(200);
  await checkState(
    ctx,
    (state) =>
      state?.writingDrafts?.w2?.text === ESSAY_ONE &&
      state?.writingDrafts?.w2?.completed === false,
    'w2 草稿写入 localStorage 且 completed=false',
  );
  await reloadPage(ctx, 'writing-page');
  await checkText(ctx, page.locator('.write-prompt-title'), /邀请外国朋友参加中秋文化节/, '刷新后仍停留在 w2');
  await checkValue(ctx, editor, ESSAY_ONE, '刷新后 w2 草稿正文保留');
  await checkText(ctx, wordCount, new RegExp(`^${W_ONE}\\s*词$`), '刷新后 w2 词数仍为 18 词');
  await checkDisabled(ctx, submit, true, 'w2 未完成，刷新后提交仍禁用');
  await checkCount(ctx, done, 0, 'w2 刷新后仍无完成横幅');
  await checkCount(ctx, page.locator('[data-testid="writing-tab-w2"] .prompt-tab-done'), 0, 'w2 刷新后仍无已完成标记');
  await checkCount(ctx, page.locator('[data-testid="writing-tab-w1"] .prompt-tab-done'), 1, 'w2 页面下 w1 标签仍显示已完成');
  await checkText(ctx, page.locator('.head-stat').nth(0), /已完成\s*1\s*\/\s*3/, 'w2 页面写作页头仍为已完成 1 / 3');
}

/* T08 翻译 t1：词数拦截、参考译文切换、提交、持久化 */
async function test08(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'translation', 'translation-page');
  const editor = page.locator('[data-testid="translation-editor"]');
  const wordCount = page.locator('[data-testid="translation-word-count"]');
  const submit = page.locator('[data-testid="submit-translation"]');
  const done = page.locator('[data-testid="translation-done"]');
  const reference = page.locator('[data-testid="reference-translation"]');
  const toggleReference = page.locator('[data-testid="toggle-reference"]');

  await checkText(ctx, page.locator('.write-prompt-title'), /二十四节气/, '翻译默认题目为 t1「二十四节气」');
  await checkAttr(ctx, page.locator('[data-testid="translation-tab-t1"]'), 'aria-current', 'page', 't1 标签为当前页');
  await checkText(ctx, page.locator('.trans-source'), /二十四节气是中国古人/, '翻译中文原文正确展示');
  await checkValue(ctx, editor, '', 't1 初始译文为空');
  await checkText(ctx, wordCount, /^0\s*词$/, 't1 初始词数 0 词');
  await checkDisabled(ctx, submit, true, '翻译 0 词时提交按钮禁用');
  await checkCount(ctx, done, 0, '翻译未完成时无完成横幅');
  await checkCount(ctx, reference, 0, '参考译文默认收起');
  await checkText(ctx, toggleReference, /参考译文/, '参考译文按钮初始文案');
  await checkText(ctx, page.locator('.head-stat').nth(0), /已完成\s*0\s*\/\s*3/, '翻译页头：已完成 0 / 3');

  await editor.fill(TRANS_SHORT);
  await checkText(ctx, wordCount, new RegExp(`^${T_SHORT}\\s*词$`), `翻译不足 40 词：词数显示 ${T_SHORT} 词`);
  await checkText(ctx, page.locator('.word-goal'), new RegExp(`还差\\s*${40 - T_SHORT}\\s*词`), `翻译词数提示还差 ${40 - T_SHORT} 词`);
  await checkDisabled(ctx, submit, true, `翻译 ${T_SHORT} 词（<40）时提交按钮禁用`);
  await checkCount(ctx, done, 0, '翻译词数不足时没有完成横幅');

  await editor.fill(TRANS_OK);
  await checkText(ctx, wordCount, new RegExp(`^${T_OK}\\s*词$`), `翻译达到字数：词数显示 ${T_OK} 词`);
  const goalText = norm(await page.locator('.word-goal').innerText());
  ctx.check(!goalText.includes('还差'), `翻译 ${T_OK} 词时不再提示「还差」`);
  await checkDisabled(ctx, submit, false, `翻译 ${T_OK} 词时提交按钮可用`);

  /* 参考译文切换 */
  await toggleReference.click();
  await reference.waitFor({ state: 'visible', timeout: 5000 });
  await checkText(ctx, reference, /参考译文/, '展开后显示「参考译文」');
  await checkText(ctx, reference, /The 24 Solar Terms is a system of time knowledge/, '参考译文正文正确展示');
  await checkText(ctx, page.locator('.sample-wordcount'), /^\d+\s*词$/, '参考译文显示词数');
  await checkText(ctx, toggleReference, /收起参考译文/, '展开后按钮变为「收起参考译文」');
  await toggleReference.click();
  await checkCount(ctx, reference, 0, '再次点击后参考译文收起');
  await checkText(ctx, toggleReference, /参考译文/, '收起后按钮恢复「参考译文」');
  await toggleReference.click();
  await reference.waitFor({ state: 'visible', timeout: 5000 });

  await submit.click();
  await checkToast(ctx, '翻译已完成，并记入今日学习记录。', '翻译提交 toast');
  await done.waitFor({ state: 'visible', timeout: 5000 });
  await checkText(ctx, done, /这段翻译已完成/, '提交后出现翻译完成横幅');
  await checkText(ctx, page.locator('.head-stat').nth(0), /已完成\s*1\s*\/\s*3/, '提交后翻译页头：已完成 1 / 3');
  await checkCount(ctx, page.locator('[data-testid="translation-tab-t1"] .prompt-tab-done'), 1, 't1 标签出现已完成标记');
  await checkText(ctx, submit, /更新完成记录/, '完成后按钮文案变为「更新完成记录」');
  await checkText(ctx, page.locator('.write-editor-meta .timer-pill'), /已完成/, '完成后计时标签显示「已完成」');
  await checkClass(ctx, page.locator('[data-testid="translation-tab-t1"]'), 'is-done', true, 't1 标签样式 is-done');
  await page.waitForTimeout(200);
  await checkState(
    ctx,
    (state) =>
      state?.translationDrafts?.t1?.completed === true &&
      state?.translationDrafts?.t1?.text === TRANS_OK,
    '提交后 localStorage 记录 t1 completed=true 且正文为 54 词',
  );
  await shot(ctx, '11-translation-t1-done');

  await reloadPage(ctx, 'translation-page');
  await checkValue(ctx, editor, TRANS_OK, '刷新后 t1 译文保留');
  await checkText(ctx, wordCount, new RegExp(`^${T_OK}\\s*词$`), '刷新后 t1 词数仍为 54 词');
  await checkVisible(ctx, done, true, '刷新后翻译完成横幅保留');
  await checkCount(ctx, reference, 0, '刷新后参考译文恢复收起');
  await checkText(ctx, page.locator('.head-stat').nth(0), /已完成\s*1\s*\/\s*3/, '刷新后翻译页头仍为已完成 1 / 3');
  await checkCount(ctx, page.locator('[data-testid="translation-tab-t1"] .prompt-tab-done'), 1, '刷新后 t1 标签仍显示已完成');
  await checkText(ctx, submit, /更新完成记录/, '刷新后按钮仍为「更新完成记录」');
}

/* T09 学习报告：指标 / 技能 / 徽章 / 时间线 / 导出 JSON */
async function test09(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'report', 'report-page');

  await checkVisible(ctx, page.locator('.demo-banner'), true, '报告页显示示例数据提示条');
  await checkText(ctx, page.locator('.demo-banner'), /示例学习数据/, '示例数据提示条文案');

  const metrics = page.locator('.report-metrics .metric-card');
  await checkCount(ctx, metrics, 4, '报告指标卡共 4 张');
  await checkText(ctx, metrics.nth(0), /累计学习\s*247\s*分钟/, '报告：累计学习 247 分钟');
  await checkText(ctx, metrics.nth(0), /今天已专注\s*103\s*分钟/, '报告：今天已专注 103 分钟');
  await checkText(ctx, metrics.nth(1), /已掌握词汇\s*19\s*\/\s*80\s*词/, '报告：已掌握词汇 19 / 80 词');
  await checkText(ctx, metrics.nth(1), /还有\s*5\s*个词在复习队列/, '报告：还有 5 个词在复习队列');
  await checkText(ctx, metrics.nth(2), /完成练习\s*8\s*项/, '报告：完成练习 8 项');
  await checkText(ctx, metrics.nth(2), /听力\s*3\s*·\s*阅读\s*3\s*·\s*写译\s*2/, '报告：听力 3 · 阅读 3 · 写译 2');
  await checkText(ctx, metrics.nth(3), /连续打卡\s*7\s*天/, '报告：连续打卡 7 天');
  await checkText(ctx, metrics.nth(3), /近 7 天累计学习\s*247\s*分钟/, '报告：近 7 天累计学习 247 分钟');

  await checkText(ctx, page.locator('.weekly-foot-total'), /7\s*天累计\s*247\s*分钟/, '周图表：7 天累计 247 分钟');
  await checkText(ctx, page.locator('.report-chart-card .panel-note'), /含今天在内\s*7\s*天/, '周图表标题：含今天在内 7 天');
  await checkCount(ctx, page.locator('.weekly-col'), 7, '周图表 7 根柱');
  await checkText(ctx, page.locator('.weekly-col.is-today .weekly-value'), /^103$/, '周图表今日柱数值 103');

  await checkText(ctx, page.locator('.overall-chip'), /整体\s*29%/, '模块进度：整体 29%（(19+8)/92）');
  const skills = page.locator('.skill-row');
  await checkCount(ctx, skills, 5, '模块进度共 5 行');
  await checkText(ctx, skills.nth(0), /词汇\s*24%/, '技能：词汇 24%');
  await checkText(ctx, skills.nth(0), /已掌握\s*19\s*·\s*学习中\s*5\s*·\s*未学\s*56/, '技能：词汇明细 19 / 5 / 56');
  await checkText(ctx, skills.nth(1), /听力\s*100%/, '技能：听力 100%');
  await checkText(ctx, skills.nth(1), /已完成\s*3\s*\/\s*3\s*篇/, '技能：听力已完成 3 / 3 篇');
  await checkText(ctx, skills.nth(2), /阅读\s*100%/, '技能：阅读 100%');
  await checkText(ctx, skills.nth(2), /已完成\s*3\s*\/\s*3\s*篇/, '技能：阅读已完成 3 / 3 篇');
  await checkText(ctx, skills.nth(3), /写作\s*33%/, '技能：写作 33%');
  await checkText(ctx, skills.nth(3), /已完成\s*1\s*\/\s*3\s*篇/, '技能：写作已完成 1 / 3 篇');
  await checkText(ctx, skills.nth(4), /翻译\s*33%/, '技能：翻译 33%');
  await checkText(ctx, skills.nth(4), /已完成\s*1\s*\/\s*3\s*段/, '技能：翻译已完成 1 / 3 段');

  await checkText(ctx, page.locator('.report-achievements .panel-note'), /7\s*\/\s*8\s*已点亮/, '成就徽章：7 / 8 已点亮');
  await checkCount(ctx, page.locator('.badge-card'), 8, '成就徽章共 8 枚');
  await checkCount(ctx, page.locator('.badge-card.is-unlocked'), 7, '已点亮徽章 7 枚');
  await checkCount(ctx, page.locator('.badge-card.is-locked'), 1, '未点亮徽章 1 枚');
  await checkClass(ctx, page.locator('[data-testid="badge-first-step"]'), 'is-unlocked', true, '徽章「初来乍到」已点亮');
  await checkClass(ctx, page.locator('[data-testid="badge-streak-3"]'), 'is-unlocked', true, '徽章「三日节奏」已点亮');
  await checkClass(ctx, page.locator('[data-testid="badge-streak-7"]'), 'is-unlocked', true, '徽章「全勤一周」已点亮');
  await checkClass(ctx, page.locator('[data-testid="badge-words-10"]'), 'is-unlocked', true, '徽章「词汇新芽」已点亮');
  await checkClass(ctx, page.locator('[data-testid="badge-words-40"]'), 'is-locked', true, '徽章「词汇达人」未点亮');
  await checkText(ctx, page.locator('[data-testid="badge-words-40"]'), /19\s*\/\s*40/, '徽章「词汇达人」进度 19 / 40');
  await checkClass(ctx, page.locator('[data-testid="badge-listening-1"]'), 'is-unlocked', true, '徽章「听力耳感」已点亮');
  await checkClass(ctx, page.locator('[data-testid="badge-reading-2"]'), 'is-unlocked', true, '徽章「阅读猎手」已点亮');
  await checkClass(ctx, page.locator('[data-testid="badge-output-1"]'), 'is-unlocked', true, '徽章「写译起步」已点亮');

  await checkText(ctx, page.locator('.report-timeline .panel-note'), /最近\s*7\s*条/, '学习足迹：最近 7 条');
  await checkVisible(ctx, page.locator('[data-testid="timeline"]'), true, '时间线列表可见');
  await checkCount(ctx, page.locator('.timeline-item'), 7, '时间线 7 条记录');
  const timelineTexts = (await page.locator('.timeline-item').allInnerTexts()).map(norm);
  const expectedTimeline = [
    /翻译\s*·\s*二十四节气/,
    /写作\s*·\s*大学生是否应该做兼职/,
    /精读\s*·\s*破损之物的第二次生命/,
    /精听\s*·\s*刷手机背后的隐藏成本/,
    /词汇自测/,
    /decline/,
    /contribute/,
  ];
  for (let i = 0; i < expectedTimeline.length; i += 1) {
    ctx.check(
      expectedTimeline[i].test(timelineTexts[i] ?? ''),
      `时间线第 ${i + 1} 条应为 ${expectedTimeline[i]}，实际「${(timelineTexts[i] ?? '').slice(0, 90)}」`,
    );
  }
  ctx.check(/54\s*词\s*·\s*25\s*分钟/.test(timelineTexts[0] ?? ''), `时间线翻译记录应含「54 词 · 25 分钟」，实际「${(timelineTexts[0] ?? '').slice(0, 100)}」`);
  ctx.check(/126\s*词\s*·\s*30\s*分钟/.test(timelineTexts[1] ?? ''), `时间线写作记录应含「126 词 · 30 分钟」，实际「${(timelineTexts[1] ?? '').slice(0, 100)}」`);
  ctx.check(/题\s*·\s*8\s*分钟/.test(timelineTexts[2] ?? ''), `时间线阅读记录应含「… 题 · 8 分钟」，实际「${(timelineTexts[2] ?? '').slice(0, 100)}」`);
  ctx.check(/题\s*·\s*11\s*分钟/.test(timelineTexts[3] ?? ''), `时间线听力记录应含「… 题 · 11 分钟」，实际「${(timelineTexts[3] ?? '').slice(0, 100)}」`);
  ctx.note(`时间线首条原文：${timelineTexts[0] ?? ''}`);
  if (timelineTexts[2]) ctx.note(`时间线阅读条目原文：${timelineTexts[2]}`);
  if (timelineTexts[3]) ctx.note(`时间线听力条目原文：${timelineTexts[3]}`);

  await shot(ctx, '12-report-completed');

  /* 导出记录：若 download 事件不可用则按任务要求跳过并记录，不计失败 */
  let download = null;
  try {
    [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 8000 }),
      page.locator('[data-testid="export-data"]').click(),
    ]);
  } catch (error) {
    ctx.note(`导出下载事件未触发（按任务要求跳过并记录，不计失败）：${String(error.message).split('\n')[0]}`);
  }
  if (download) {
    await checkToast(ctx, '学习记录已导出为 JSON 文件。', '导出记录 toast');
    const suggested = download.suggestedFilename();
    ctx.check(
      /^cet4-study-backup-\d{4}-\d{2}-\d{2}\.json$/.test(suggested),
      `导出文件名格式应为 cet4-study-backup-YYYY-MM-DD.json（实际 ${suggested}）`,
    );
    let exported = null;
    try {
      const filePath = await download.path();
      if (filePath) exported = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      else ctx.fail('导出下载已触发但 download.path() 为空，无法校验文件内容');
    } catch (error) {
      ctx.fail(`读取导出 JSON 失败：${String(error.message).split('\n')[0]}`);
    }
    if (exported) {
      ctx.check(exported.version === 1, `导出 JSON version 应为 1（实际 ${exported.version}）`);
      ctx.check(exported.name === 'Niu & Luo', `导出 JSON name 应为 Niu & Luo（实际 ${exported.name}）`);
      ctx.check(exported.dailyWordGoal === 20, `导出 JSON dailyWordGoal 应为 20（实际 ${exported.dailyWordGoal}）`);
      ctx.check(exported.readingResults?.r3?.score === 5, `导出 JSON readingResults.r3.score 应为 5（实际 ${exported.readingResults?.r3?.score}）`);
      ctx.check(exported.listeningResults?.l3?.score === 4, `导出 JSON listeningResults.l3.score 应为 4（实际 ${exported.listeningResults?.l3?.score}）`);
      ctx.check(exported.writingDrafts?.w1?.completed === true, '导出 JSON writingDrafts.w1.completed 应为 true');
      ctx.check(exported.translationDrafts?.t1?.completed === true, '导出 JSON translationDrafts.t1.completed 应为 true');
      ctx.check(exported.wordProgress?.v012 === 'mastered', '导出 JSON wordProgress.v012 应为 mastered');
      ctx.check(
        Array.isArray(exported.activity) && exported.activity.length === 21,
        `导出 JSON activity 应有 21 条（实际 ${Array.isArray(exported.activity) ? exported.activity.length : '非数组'}）`,
      );
      ctx.note(`导出文件 ${suggested} 解析成功（activity=${exported.activity?.length} 条）`);
    }
  }
}

/* T10 总览联动：完成 l3/r3/w1/t1 后的清单、统计、模块进度 */
async function test10(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'overview', 'dashboard');

  await checkText(ctx, page.locator('.dash-greeting'), /Niu & Luo/, '总览问候仍为 Niu & Luo');
  await checkText(ctx, page.locator('.dash-day-status'), /今日清单\s*4\s*\/\s*5/, '完成 l3/r3/w1/t1 后今日清单 4 / 5');
  await checkCount(ctx, page.locator('.plan-row.is-done'), 4, '今日清单已完成 4 项');
  await checkText(ctx, page.locator('.plan-summary-text'), /4\s*\/\s*5\s*已完成/, '今日清单汇总 4 / 5 已完成');
  await checkText(ctx, page.locator('[data-testid="plan-vocab"]'), /10\s*\/\s*20\s*词/, 'plan-vocab 提示 10 / 20 词');
  await checkClass(ctx, page.locator('[data-testid="plan-vocab"]'), 'is-done', false, '词汇目标未完成（10 / 20）');
  await checkText(ctx, page.locator('[data-testid="plan-vocab"]'), /去背词/, 'plan-vocab CTA 为「去背词」');
  for (const key of ['listening', 'reading', 'writing', 'translation']) {
    await checkClass(ctx, page.locator(`[data-testid="plan-${key}"]`), 'is-done', true, `plan-${key} 已完成`);
    await checkText(ctx, page.locator(`[data-testid="plan-${key}"]`), /已完成/, `plan-${key} 显示已完成`);
  }

  const stats = page.locator('.stat-strip .stat-item');
  await checkText(ctx, stats.nth(0), /今日专注\s*103\s*分钟/, '速览：今日专注 103 分钟');
  await checkText(ctx, stats.nth(1), /连续打卡\s*7\s*天/, '速览：连续打卡 7 天');
  await checkText(ctx, stats.nth(2), /已掌握词汇\s*19\s*\/\s*80\s*词/, '速览：已掌握词汇 19 / 80 词');
  await checkText(ctx, stats.nth(3), /完成练习\s*8\s*项/, '速览：完成练习 8 项');

  const modules = {
    'module-vocab': [/已掌握\s*19\s*\/\s*80/, /下一个词：\s*contribute/],
    'module-listening': [/已完成\s*3\s*\/\s*3/, /三篇精听都已完成/, /回顾练习/],
    'module-reading': [/已完成\s*3\s*\/\s*3/, /三篇阅读都已完成/, /回顾练习/],
    'module-output': [/已完成\s*2\s*\/\s*6/, /下一题：\s*邀请外国朋友参加中秋文化节/, /去写作/],
  };
  for (const [testId, patterns] of Object.entries(modules)) {
    for (const pattern of patterns) {
      await checkText(ctx, page.locator(`[data-testid="${testId}"]`), pattern, `模块卡片 ${testId}`);
    }
  }
  await checkText(ctx, page.locator('.dash-hero-actions a.btn-primary'), /继续背词/, '主 CTA 仍为「继续背词」（词汇未达标）');
  await checkAttr(ctx, page.locator('.dash-hero-actions a.btn-primary'), 'href', '#/vocabulary', '主 CTA 指向 #/vocabulary');
  await checkText(ctx, page.locator('.side-goal-count'), /10\s*\/\s*20/, '侧边栏今日词汇 10 / 20');
  await checkText(ctx, page.locator('.side-goal-note'), /再记\s*10\s*个词/, '侧边栏提示再记 10 个词');
  await shot(ctx, '13-overview-progress');
}

/* T11 设置：打开/关闭/Esc、改名、目标日、每日词量、保存联动与持久化 */
async function test11(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'overview', 'dashboard');
  const profile = page.locator('[data-testid="profile-button"]');

  let dialog = await openSettings(ctx);
  await checkCount(ctx, dialog, 1, '点击头像打开设置弹窗');
  await checkText(ctx, dialog.locator('.modal-title'), /学习设置/, '弹窗标题为「学习设置」');
  await checkAttr(ctx, dialog, 'aria-modal', 'true', '弹窗 aria-modal=true');
  await checkValue(ctx, page.locator('[data-testid="settings-name"]'), 'Niu & Luo', '设置弹窗回填当前昵称 Niu & Luo');
  await checkValue(ctx, page.locator('[data-testid="settings-target-date"]'), DEFAULT_TARGET, `设置弹窗回填默认目标日 ${DEFAULT_TARGET}`);
  await checkAttr(ctx, goalButton(page, '20 词'), 'aria-pressed', 'true', '默认每日词量 20 词选中');
  await checkVisible(ctx, page.locator('.settings-demo-badge'), true, '示例状态下弹窗显示「示例进度」徽标');
  await checkVisible(ctx, page.locator('[data-testid="reset-progress"]'), true, '弹窗显示「清空学习进度」');
  await checkVisible(ctx, page.locator('.settings-data-actions button').filter({ hasText: '载入示例进度' }), true, '弹窗显示「载入示例进度」');
  await shot(ctx, '14-settings-modal', { fullPage: false });

  await closeSettingsEsc(ctx);
  await checkCount(ctx, page.locator('[role="dialog"]'), 0, '按 Esc 关闭设置弹窗');

  dialog = await openSettings(ctx);
  await page.locator('.modal-actions button').filter({ hasText: '取消' }).click();
  await dialog.waitFor({ state: 'hidden', timeout: 4000 });
  await checkCount(ctx, page.locator('[role="dialog"]'), 0, '点击「取消」关闭设置弹窗');

  dialog = await openSettings(ctx);
  await page.locator('[data-testid="settings-name"]').fill('QA 小测');
  await page.locator('[data-testid="settings-target-date"]').fill(NEW_TARGET);
  await goalButton(page, '10 词').click();
  await checkAttr(ctx, goalButton(page, '10 词'), 'aria-pressed', 'true', '选择 10 词后按钮选中');
  await checkAttr(ctx, goalButton(page, '20 词'), 'aria-pressed', 'false', '选择 10 词后 20 词取消选中');
  await page.locator('[data-testid="save-settings"]').click();
  await checkToast(ctx, '学习设置已保存。', '保存设置 toast');
  await dialog.waitFor({ state: 'hidden', timeout: 5000 });
  await settleText(page.locator('.dash-greeting'), 'QA 小测');

  const expectedNewDays = daysBetweenKeys(await browserTodayKey(page), NEW_TARGET);
  await checkText(ctx, page.locator('.dash-greeting'), /QA 小测/, '保存后首页问候显示新昵称 QA 小测');
  await checkText(ctx, page.locator('.profile-copy strong'), /^QA 小测$/, '顶栏头像旁显示新昵称');
  await checkAttr(ctx, profile, 'aria-label', 'QA 小测 的学习设置', '头像按钮 aria-label 同步新昵称');
  await checkText(ctx, page.locator('.countdown-date'), NEW_TARGET_CN, `首页倒计时日期更新为 ${NEW_TARGET_CN}`);
  await checkText(ctx, page.locator('.countdown-caption'), /距离目标考试日/, '目标日改为未来日期后倒计时说明为「距离目标考试日」');
  await checkText(ctx, page.locator('.countdown-number'), new RegExp(`^${expectedNewDays}\\s*天$`), `倒计时天数更新为 ${expectedNewDays} 天`);

  await checkText(ctx, page.locator('.dash-day-status'), /今日清单\s*5\s*\/\s*5/, '每日词量改为 10 后今日清单 5 / 5');
  await checkText(ctx, page.locator('[data-testid="plan-vocab"]'), /10\s*\/\s*10\s*词/, 'plan-vocab 提示 10 / 10 词');
  await checkClass(ctx, page.locator('[data-testid="plan-vocab"]'), 'is-done', true, '词量目标达成后 plan-vocab 标记已完成');
  await checkText(ctx, page.locator('[data-testid="plan-vocab"]'), /已完成/, 'plan-vocab 状态显示已完成');
  await checkCount(ctx, page.locator('.plan-row.is-done'), 5, '今日清单 5 项全部完成');
  await checkText(ctx, page.locator('.plan-summary-text'), /5\s*\/\s*5\s*已完成/, '今日清单汇总 5 / 5 已完成');
  await checkText(ctx, page.locator('.dash-hero-actions a.btn-primary'), /去学习报告/, '清单全完成后主 CTA 变为「去学习报告」');
  await checkAttr(ctx, page.locator('.dash-hero-actions a.btn-primary'), 'href', '#/report', '主 CTA 指向 #/report');
  await checkText(ctx, page.locator('.side-goal-count'), /10\s*\/\s*10/, '侧边栏今日词汇 10 / 10');
  await checkText(ctx, page.locator('.side-goal-note'), /今日词汇目标已完成/, '侧边栏提示今日词汇目标已完成');
  await shot(ctx, '15-overview-after-settings');

  /* 刷新后设置持久化 */
  await reloadPage(ctx, 'dashboard');
  await checkText(ctx, page.locator('.dash-greeting'), /QA 小测/, '刷新后昵称仍为 QA 小测');
  await checkText(ctx, page.locator('[data-testid="plan-vocab"]'), /10\s*\/\s*10\s*词/, '刷新后每日词量仍为 10（10 / 10 词）');
  await checkText(ctx, page.locator('.countdown-date'), NEW_TARGET_CN, '刷新后目标日仍为 ' + NEW_TARGET_CN);
  await checkText(ctx, page.locator('.countdown-number'), new RegExp(`^${expectedNewDays}\\s*天$`), `刷新后倒计时仍为 ${expectedNewDays} 天`);
  await checkVisible(ctx, page.locator('.demo-chip'), true, '刷新后仍显示示例进度标记');
  await checkState(
    ctx,
    (state) =>
      state?.name === 'QA 小测' &&
      state?.targetDate === NEW_TARGET &&
      state?.dailyWordGoal === 10 &&
      state?.isDemo === true &&
      state?.activity?.length === 21,
    '刷新后 localStorage 中昵称/目标日/每日词量/示例标记/活动数(21) 均持久化',
  );

  dialog = await openSettings(ctx);
  await checkValue(ctx, page.locator('[data-testid="settings-name"]'), 'QA 小测', '重新打开设置回填昵称 QA 小测');
  await checkValue(ctx, page.locator('[data-testid="settings-target-date"]'), NEW_TARGET, '重新打开设置回填新目标日');
  await checkAttr(ctx, goalButton(page, '10 词'), 'aria-pressed', 'true', '重新打开设置回填 10 词选中');
  await closeSettingsEsc(ctx);
  await checkCount(ctx, page.locator('[role="dialog"]'), 0, 'Esc 再次关闭设置弹窗');
}

/* T12 清空进度：全新状态（0/5 清单、空时间线、空报告、空词库筛选、草稿清零） */
async function test12(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'overview', 'dashboard');
  let dialog = await openSettings(ctx);
  await page.locator('[data-testid="reset-progress"]').click();
  await page.locator('.settings-confirm').waitFor({ state: 'visible', timeout: 5000 });
  await checkText(ctx, page.locator('.settings-confirm'), /确认清空全部学习进度/, '清空进度二次确认文案');
  await checkText(ctx, page.locator('.settings-confirm'), /昵称、目标日与每日词量会保留/, '清空进度说明保留设置项');
  await checkText(ctx, page.locator('[data-testid="confirm-reset"]'), /确认清空/, '确认按钮文案为「确认清空」');
  await page.locator('[data-testid="confirm-reset"]').click();
  await checkToast(ctx, '学习进度已清空，从今天重新开始。', '清空进度 toast');
  await dialog.waitFor({ state: 'hidden', timeout: 5000 });
  await settleText(page.locator('.dash-day-status'), '今日清单 0 / 5');

  await checkText(ctx, page.locator('.dash-greeting'), /QA 小测/, '清空后昵称保留 QA 小测');
  await checkText(ctx, page.locator('.dash-day-status'), /今日清单\s*0\s*\/\s*5/, '清空后今日清单 0 / 5');
  await checkCount(ctx, page.locator('.plan-row.is-done'), 0, '清空后无已完成计划项');
  await checkText(ctx, page.locator('[data-testid="plan-vocab"]'), /0\s*\/\s*10\s*词/, '清空后 plan-vocab 提示 0 / 10 词（词量目标保留）');
  await checkText(ctx, page.locator('[data-testid="plan-vocab"]'), /去背词/, '清空后 plan-vocab CTA 为「去背词」');
  await checkText(ctx, page.locator('[data-testid="plan-listening"]'), /去精听/, '清空后 plan-listening CTA 为「去精听」');
  await checkText(ctx, page.locator('[data-testid="plan-reading"]'), /去阅读/, '清空后 plan-reading CTA 为「去阅读」');
  await checkText(ctx, page.locator('[data-testid="plan-writing"]'), /去写作/, '清空后 plan-writing CTA 为「去写作」');
  await checkText(ctx, page.locator('[data-testid="plan-translation"]'), /去翻译/, '清空后 plan-translation CTA 为「去翻译」');
  await checkText(ctx, page.locator('.dash-hero-actions a.btn-primary'), /开始背词/, '清空后主 CTA 为「开始背词」');
  await checkAttr(ctx, page.locator('.dash-hero-actions a.btn-primary'), 'href', '#/vocabulary', '清空后主 CTA 指向 #/vocabulary');

  const stats = page.locator('.stat-strip .stat-item');
  await checkText(ctx, stats.nth(0), /今日专注\s*0\s*分钟/, '清空后今日专注 0 分钟');
  await checkText(ctx, stats.nth(1), /连续打卡\s*0\s*天/, '清空后连续打卡 0 天');
  await checkText(ctx, stats.nth(2), /已掌握词汇\s*0\s*\/\s*80\s*词/, '清空后已掌握词汇 0 / 80 词');
  await checkText(ctx, stats.nth(3), /完成练习\s*0\s*项/, '清空后完成练习 0 项');

  await checkText(ctx, page.locator('[data-testid="module-vocab"]'), /已掌握\s*0\s*\/\s*80/, '清空后词汇模块 0 / 80');
  await checkText(ctx, page.locator('[data-testid="module-vocab"]'), /下一个词：\s*access/, '清空后下一个词为 access');
  await checkText(ctx, page.locator('[data-testid="module-listening"]'), /已完成\s*0\s*\/\s*3/, '清空后听力模块 0 / 3');
  await checkText(ctx, page.locator('[data-testid="module-reading"]'), /已完成\s*0\s*\/\s*3/, '清空后阅读模块 0 / 3');
  await checkText(ctx, page.locator('[data-testid="module-output"]'), /已完成\s*0\s*\/\s*6/, '清空后写译模块 0 / 6');
  await checkText(ctx, page.locator('[data-testid="module-output"]'), /下一题：\s*大学生是否应该做兼职/, '清空后下一题回到 w1');
  await checkCount(ctx, page.locator('.demo-chip'), 0, '清空后顶栏不再显示示例进度标记');
  await checkText(ctx, page.locator('.countdown-date'), NEW_TARGET_CN, '清空后目标日保留 ' + NEW_TARGET_CN);
  await checkState(
    ctx,
    (state) =>
      state?.isDemo === false &&
      state?.name === 'QA 小测' &&
      state?.targetDate === NEW_TARGET &&
      state?.dailyWordGoal === 10 &&
      Array.isArray(state?.activity) &&
      state.activity.length === 0 &&
      Object.keys(state.wordProgress ?? {}).length === 0 &&
      Object.keys(state.readingResults ?? {}).length === 0 &&
      Object.keys(state.listeningResults ?? {}).length === 0 &&
      Object.keys(state.writingDrafts ?? {}).length === 0 &&
      Object.keys(state.translationDrafts ?? {}).length === 0,
    '清空后 localStorage：isDemo=false、所有进度/草稿清空、设置保留',
  );
  await shot(ctx, '16-overview-fresh');

  /* 空报告 */
  await gotoPage(ctx, 'report', 'report-page');
  await checkCount(ctx, page.locator('.demo-banner'), 0, '全新状态报告页不显示示例提示条');
  const metrics = page.locator('.report-metrics .metric-card');
  await checkText(ctx, metrics.nth(0), /累计学习\s*0\s*分钟/, '空报告：累计学习 0 分钟');
  await checkText(ctx, metrics.nth(0), /今天已专注\s*0\s*分钟/, '空报告：今天已专注 0 分钟');
  await checkText(ctx, metrics.nth(1), /已掌握词汇\s*0\s*\/\s*80\s*词/, '空报告：已掌握词汇 0 / 80 词');
  await checkText(ctx, metrics.nth(1), /还有\s*0\s*个词在复习队列/, '空报告：还有 0 个词在复习队列');
  await checkText(ctx, metrics.nth(2), /完成练习\s*0\s*项/, '空报告：完成练习 0 项');
  await checkText(ctx, metrics.nth(2), /听力\s*0\s*·\s*阅读\s*0\s*·\s*写译\s*0/, '空报告：听力 0 · 阅读 0 · 写译 0');
  await checkText(ctx, metrics.nth(3), /连续打卡\s*0\s*天/, '空报告：连续打卡 0 天');
  await checkText(ctx, metrics.nth(3), /近 7 天累计学习\s*0\s*分钟/, '空报告：近 7 天累计学习 0 分钟');
  await checkText(ctx, page.locator('.weekly-foot-total'), /7\s*天累计\s*0\s*分钟/, '空报告：7 天累计 0 分钟');
  await checkCount(ctx, page.locator('.weekly-col.is-empty'), 7, '空报告：周图表 7 天全为空');
  await checkText(ctx, page.locator('.overall-chip'), /整体\s*0%/, '空报告：整体 0%');
  const skillTexts = (await page.locator('.skill-row').allInnerTexts()).map(norm);
  ctx.check(
    skillTexts.length === 5 && skillTexts.every((text) => /0%/.test(text)),
    `空报告：5 项技能进度均为 0%（实际 ${skillTexts.join(' | ')}）`,
  );
  await checkText(ctx, page.locator('.report-achievements .panel-note'), /0\s*\/\s*8\s*已点亮/, '空报告：0 / 8 已点亮');
  await checkCount(ctx, page.locator('.badge-card.is-unlocked'), 0, '空报告：无已点亮徽章');
  await checkCount(ctx, page.locator('.badge-card.is-locked'), 8, '空报告：8 枚徽章全部未点亮');
  await checkText(ctx, page.locator('[data-testid="badge-first-step"]'), /0\s*\/\s*1/, '空报告：初来乍到 0 / 1');
  await checkText(ctx, page.locator('[data-testid="badge-words-40"]'), /0\s*\/\s*40/, '空报告：词汇达人 0 / 40');
  await checkText(ctx, page.locator('[data-testid="badge-output-1"]'), /0\s*\/\s*1/, '空报告：写译起步 0 / 1');
  await checkCount(ctx, page.locator('[data-testid="timeline"]'), 0, '空报告：时间线列表不存在');
  await checkVisible(ctx, page.locator('.timeline-empty'), true, '空报告：显示空时间线占位');
  await checkText(ctx, page.locator('.timeline-empty'), /还没有学习记录/, '空报告：空时间线文案');
  await shot(ctx, '17-report-empty');

  /* 空词库 */
  await gotoPage(ctx, 'vocabulary', 'vocabulary-page');
  await checkText(ctx, page.locator('.flash-position'), /第\s*1\s*\/\s*80\s*词/, '全新状态闪卡定位第 1 / 80 词');
  await checkText(ctx, page.locator('[data-testid="flash-word"]'), /^access$/, '全新状态闪卡首个词为 access');
  await checkText(ctx, page.locator('.flash-meta .status-pill'), /^未学$/, '全新状态 v001 状态为未学');
  await checkText(ctx, page.locator('.head-stat').nth(0), /今日词汇\s*0\s*\/\s*10/, '全新状态今日词汇 0 / 10');
  await checkText(ctx, page.locator('.head-stat').nth(1), /已掌握\s*0\s*\/\s*80/, '全新状态已掌握 0 / 80');
  await checkText(ctx, page.locator('.vocab-tabs-note'), /未学\s*80\s*·\s*学习中\s*0\s*·\s*已掌握\s*0/, '全新状态词汇统计 80 / 0 / 0');
  await page.locator('[data-testid="vocab-tab-list"]').click();
  await page.locator('[data-testid="list-panel"]').waitFor({ state: 'visible', timeout: 5000 });
  await checkText(ctx, page.locator('.word-list-meta'), /共\s*80\s*个词/, '全新状态词库共 80 个词');
  await checkText(ctx, page.locator('[data-testid="filter-mastered"]'), /已掌握\s*0/, '全新状态已掌握筛选计数 0');
  await page.locator('[data-testid="filter-mastered"]').click();
  await page.locator('.empty-state').waitFor({ state: 'visible', timeout: 5000 });
  await checkText(ctx, page.locator('.word-list-meta'), /共\s*0\s*个词（已筛选）/, '全新状态已掌握筛选：共 0 个词（已筛选）');
  await checkCount(ctx, page.locator('[data-testid^="word-row-"]'), 0, '全新状态已掌握筛选无单词行');
  await checkText(ctx, page.locator('.empty-state'), /没有找到匹配的单词/, '全新状态筛选空状态文案');
  await page.locator('.empty-state .btn').click();
  await checkText(ctx, page.locator('.word-list-meta'), /共\s*80\s*个词/, '空状态清除筛选后恢复 80 个词');
  await checkCount(ctx, page.locator('[data-testid^="word-row-"]'), 12, '清除筛选后恢复 12 行');

  /* 草稿清零：写作 w1 / 翻译 t1 */
  await gotoPage(ctx, 'writing/w1', 'writing-page');
  await checkText(ctx, page.locator('.write-prompt-title'), /大学生是否应该做兼职/, '清空后写作 w1 题目正常');
  await checkValue(ctx, page.locator('[data-testid="writing-editor"]'), '', '清空后 w1 草稿为空');
  await checkText(ctx, page.locator('[data-testid="writing-word-count"]'), /^0\s*词$/, '清空后 w1 词数 0 词');
  await checkDisabled(ctx, page.locator('[data-testid="submit-writing"]'), true, '清空后 w1 提交禁用');
  await checkCount(ctx, page.locator('[data-testid="writing-done"]'), 0, '清空后 w1 无完成横幅');
  await checkCount(ctx, page.locator('[data-testid="writing-tab-w1"] .prompt-tab-done'), 0, '清空后 w1 标签无完成标记');
  await checkCount(ctx, page.locator('[data-testid="writing-tab-w2"] .prompt-tab-done'), 0, '清空后 w2 标签无完成标记');
  await checkText(ctx, page.locator('.head-stat').nth(0), /已完成\s*0\s*\/\s*3/, '清空后写作页头已完成 0 / 3');

  await gotoPage(ctx, 'translation/t1', 'translation-page');
  await checkText(ctx, page.locator('.write-prompt-title'), /二十四节气/, '清空后翻译 t1 题目正常');
  await checkValue(ctx, page.locator('[data-testid="translation-editor"]'), '', '清空后 t1 译文为空');
  await checkText(ctx, page.locator('[data-testid="translation-word-count"]'), /^0\s*词$/, '清空后 t1 词数 0 词');
  await checkDisabled(ctx, page.locator('[data-testid="submit-translation"]'), true, '清空后 t1 提交禁用');
  await checkCount(ctx, page.locator('[data-testid="translation-done"]'), 0, '清空后 t1 无完成横幅');
  await checkCount(ctx, page.locator('[data-testid="translation-tab-t1"] .prompt-tab-done'), 0, '清空后 t1 标签无完成标记');
  await checkText(ctx, page.locator('.head-stat').nth(0), /已完成\s*0\s*\/\s*3/, '清空后翻译页头已完成 0 / 3');
}

/* T13 载入示例进度 → 报告恢复 → 恢复默认设置 → 最终回归 */
async function test13(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'overview', 'dashboard');
  let dialog = await openSettings(ctx);
  await checkValue(ctx, page.locator('[data-testid="settings-name"]'), 'QA 小测', '清空后昵称仍保留 QA 小测');
  await page.locator('.settings-data-actions button').filter({ hasText: '载入示例进度' }).click();
  await page.locator('.settings-confirm').waitFor({ state: 'visible', timeout: 5000 });
  await checkText(ctx, page.locator('.settings-confirm'), /确认载入示例进度/, '载入示例进度二次确认文案');
  await checkText(ctx, page.locator('[data-testid="confirm-reset"]'), /确认载入/, '确认按钮文案为「确认载入」');
  await page.locator('[data-testid="confirm-reset"]').click();
  await checkToast(ctx, '已载入示例学习进度。', '载入示例进度 toast');
  await dialog.waitFor({ state: 'hidden', timeout: 5000 });
  await settleText(page.locator('.dash-day-status'), '今日清单 2 / 5');

  const expectedNewDays = daysBetweenKeys(await browserTodayKey(page), NEW_TARGET);
  await checkText(ctx, page.locator('.dash-greeting'), /QA 小测/, '载入示例后昵称保留 QA 小测');
  await checkVisible(ctx, page.locator('.demo-chip'), true, '载入示例后顶栏显示示例进度标记');
  await checkText(ctx, page.locator('.dash-day-status'), /今日清单\s*2\s*\/\s*5/, '载入示例后今日清单 2 / 5');
  await checkText(ctx, page.locator('[data-testid="plan-vocab"]'), /8\s*\/\s*10\s*词/, '载入示例后 plan-vocab 8 / 10 词（词量保留 10）');
  await checkClass(ctx, page.locator('[data-testid="plan-vocab"]'), 'is-done', false, '载入示例后词汇目标未完成（8 / 10）');
  await checkText(ctx, page.locator('[data-testid="plan-listening"]'), /已完成/, '载入示例后听力清单已完成');
  await checkText(ctx, page.locator('[data-testid="plan-reading"]'), /已完成/, '载入示例后阅读清单已完成');
  await checkText(ctx, page.locator('[data-testid="plan-writing"]'), /去写作/, '载入示例后写作清单未完成');
  await checkText(ctx, page.locator('[data-testid="plan-translation"]'), /去翻译/, '载入示例后翻译清单未完成');
  await checkCount(ctx, page.locator('.plan-row.is-done'), 2, '载入示例后今日清单已完成 2 项');
  await checkText(ctx, page.locator('.dash-hero-actions a.btn-primary'), /继续背词/, '载入示例后主 CTA 为「继续背词」');
  await checkAttr(ctx, page.locator('.dash-hero-actions a.btn-primary'), 'href', '#/vocabulary', '载入示例后主 CTA 指向 #/vocabulary');

  const stats = page.locator('.stat-strip .stat-item');
  await checkText(ctx, stats.nth(0), /今日专注\s*22\s*分钟/, '载入示例后今日专注 22 分钟');
  await checkText(ctx, stats.nth(1), /连续打卡\s*7\s*天/, '载入示例后连续打卡 7 天');
  await checkText(ctx, stats.nth(2), /已掌握词汇\s*18\s*\/\s*80\s*词/, '载入示例后已掌握词汇 18 / 80 词');
  await checkText(ctx, stats.nth(3), /完成练习\s*4\s*项/, '载入示例后完成练习 4 项');

  await checkText(ctx, page.locator('[data-testid="module-vocab"]'), /已掌握\s*18\s*\/\s*80/, '载入示例后词汇模块 18 / 80');
  await checkText(ctx, page.locator('[data-testid="module-vocab"]'), /下一个词：\s*contribute/, '载入示例后下一个词 contribute');
  await checkText(ctx, page.locator('[data-testid="module-listening"]'), /已完成\s*2\s*\/\s*3/, '载入示例后听力模块 2 / 3');
  await checkText(ctx, page.locator('[data-testid="module-listening"]'), /下一篇：\s*刷手机背后的隐藏成本/, '载入示例后下一篇听力 l3');
  await checkText(ctx, page.locator('[data-testid="module-reading"]'), /已完成\s*2\s*\/\s*3/, '载入示例后阅读模块 2 / 3');
  await checkText(ctx, page.locator('[data-testid="module-reading"]'), /下一篇：\s*破损之物的第二次生命/, '载入示例后下一篇阅读 r3');
  await checkText(ctx, page.locator('[data-testid="module-output"]'), /已完成\s*0\s*\/\s*6/, '载入示例后写译模块 0 / 6');
  await checkText(ctx, page.locator('[data-testid="module-output"]'), /下一题：\s*大学生是否应该做兼职/, '载入示例后下一题回到 w1');
  await checkText(ctx, page.locator('.countdown-date'), NEW_TARGET_CN, '载入示例后目标日保留 ' + NEW_TARGET_CN);
  await checkText(ctx, page.locator('.countdown-number'), new RegExp(`^${expectedNewDays}\\s*天$`), `载入示例后倒计时 ${expectedNewDays} 天`);
  await checkState(
    ctx,
    (state) =>
      state?.isDemo === true &&
      state?.name === 'QA 小测' &&
      state?.targetDate === NEW_TARGET &&
      state?.dailyWordGoal === 10 &&
      state?.activity?.length === 14 &&
      state?.readingResults?.r1?.score === 4 &&
      state?.readingResults?.r2?.score === 3 &&
      state?.readingResults?.r3 === undefined &&
      state?.listeningResults?.l1?.score === 3 &&
      state?.listeningResults?.l2?.score === 3 &&
      state?.listeningResults?.l3 === undefined &&
      Object.keys(state?.writingDrafts ?? {}).length === 0 &&
      Object.keys(state?.translationDrafts ?? {}).length === 0 &&
      Object.values(state?.wordProgress ?? {}).filter((value) => value === 'mastered').length === 18 &&
      Object.values(state?.wordProgress ?? {}).filter((value) => value === 'learning').length === 6,
    '载入示例后 localStorage 为完整示例状态（活动 14、阅读/听力各 2 篇、写译草稿清空、单词 18 掌握 6 学习中）',
  );
  await shot(ctx, '18-demo-restored-overview');

  /* 示例报告：指标 / 徽章 / 时间线 */
  await gotoPage(ctx, 'report', 'report-page');
  await checkVisible(ctx, page.locator('.demo-banner'), true, '载入示例后报告页显示示例数据提示条');
  await checkText(ctx, page.locator('.demo-banner'), /示例学习数据/, '示例数据提示条文案');
  const metrics = page.locator('.report-metrics .metric-card');
  await checkText(ctx, metrics.nth(0), /累计学习\s*166\s*分钟/, '示例报告：累计学习 166 分钟');
  await checkText(ctx, metrics.nth(0), /今天已专注\s*22\s*分钟/, '示例报告：今天已专注 22 分钟');
  await checkText(ctx, metrics.nth(1), /已掌握词汇\s*18\s*\/\s*80\s*词/, '示例报告：已掌握词汇 18 / 80 词');
  await checkText(ctx, metrics.nth(1), /还有\s*6\s*个词在复习队列/, '示例报告：还有 6 个词在复习队列');
  await checkText(ctx, metrics.nth(2), /完成练习\s*4\s*项/, '示例报告：完成练习 4 项');
  await checkText(ctx, metrics.nth(2), /听力\s*2\s*·\s*阅读\s*2\s*·\s*写译\s*0/, '示例报告：听力 2 · 阅读 2 · 写译 0');
  await checkText(ctx, metrics.nth(3), /连续打卡\s*7\s*天/, '示例报告：连续打卡 7 天');
  await checkText(ctx, metrics.nth(3), /近 7 天累计学习\s*166\s*分钟/, '示例报告：近 7 天累计学习 166 分钟');
  await checkText(ctx, page.locator('.weekly-foot-total'), /7\s*天累计\s*166\s*分钟/, '示例报告：7 天累计 166 分钟');
  await checkCount(ctx, page.locator('.weekly-col'), 7, '示例报告：周图表 7 根柱');
  await checkText(ctx, page.locator('.weekly-col.is-today .weekly-value'), /^22$/, '示例报告：今日柱数值 22');
  await checkText(ctx, page.locator('.overall-chip'), /整体\s*24%/, '示例报告：整体 24%（(18+4)/92）');
  const skills = page.locator('.skill-row');
  await checkText(ctx, skills.nth(0), /词汇\s*23%/, '示例报告：词汇 23%');
  await checkText(ctx, skills.nth(0), /已掌握\s*18\s*·\s*学习中\s*6\s*·\s*未学\s*56/, '示例报告：词汇明细 18 / 6 / 56');
  await checkText(ctx, skills.nth(1), /听力\s*67%/, '示例报告：听力 67%');
  await checkText(ctx, skills.nth(2), /阅读\s*67%/, '示例报告：阅读 67%');
  await checkText(ctx, skills.nth(3), /写作\s*0%/, '示例报告：写作 0%');
  await checkText(ctx, skills.nth(4), /翻译\s*0%/, '示例报告：翻译 0%');
  await checkText(ctx, page.locator('.report-achievements .panel-note'), /6\s*\/\s*8\s*已点亮/, '示例报告：6 / 8 已点亮');
  await checkCount(ctx, page.locator('.badge-card.is-unlocked'), 6, '示例报告：已点亮徽章 6 枚');
  await checkCount(ctx, page.locator('.badge-card.is-locked'), 2, '示例报告：未点亮徽章 2 枚');
  await checkClass(ctx, page.locator('[data-testid="badge-first-step"]'), 'is-unlocked', true, '示例报告：初来乍到已点亮');
  await checkClass(ctx, page.locator('[data-testid="badge-streak-3"]'), 'is-unlocked', true, '示例报告：三日节奏已点亮');
  await checkClass(ctx, page.locator('[data-testid="badge-streak-7"]'), 'is-unlocked', true, '示例报告：全勤一周已点亮');
  await checkClass(ctx, page.locator('[data-testid="badge-words-10"]'), 'is-unlocked', true, '示例报告：词汇新芽已点亮');
  await checkClass(ctx, page.locator('[data-testid="badge-words-40"]'), 'is-locked', true, '示例报告：词汇达人未点亮');
  await checkText(ctx, page.locator('[data-testid="badge-words-40"]'), /18\s*\/\s*40/, '示例报告：词汇达人 18 / 40');
  await checkClass(ctx, page.locator('[data-testid="badge-listening-1"]'), 'is-unlocked', true, '示例报告：听力耳感已点亮');
  await checkClass(ctx, page.locator('[data-testid="badge-reading-2"]'), 'is-unlocked', true, '示例报告：阅读猎手已点亮');
  await checkClass(ctx, page.locator('[data-testid="badge-output-1"]'), 'is-locked', true, '示例报告：写译起步未点亮');
  await checkText(ctx, page.locator('[data-testid="badge-output-1"]'), /0\s*\/\s*1/, '示例报告：写译起步 0 / 1');
  await checkCount(ctx, page.locator('.timeline-item'), 7, '示例报告：时间线 7 条');
  const demoTimeline = (await page.locator('.timeline-item').allInnerTexts()).map(norm);
  for (const expected of [/精读\s*·\s*你从不重读的笔记/, /精听\s*·\s*绿色离校周/, /词汇闪卡/, /词汇自测/]) {
    ctx.check(
      demoTimeline.some((text) => expected.test(text)),
      `示例报告时间线应包含 ${expected}（实际：${demoTimeline.map((t) => t.slice(0, 28)).join(' | ')}）`,
    );
  }
  await shot(ctx, '19-report-demo');

  /* 恢复默认设置（昵称 / 目标日 / 每日词量），并验证示例进度未被破坏 */
  await page.locator('[data-testid="profile-button"]').click();
  const settingsDialog = page.locator('[role="dialog"]');
  await settingsDialog.waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('[data-testid="settings-name"]').fill('Niu & Luo');
  await page.locator('[data-testid="settings-target-date"]').fill(DEFAULT_TARGET);
  await goalButton(page, '20 词').click();
  await page.locator('[data-testid="save-settings"]').click();
  await checkToast(ctx, '学习设置已保存。', '恢复默认设置 toast');
  await settingsDialog.waitFor({ state: 'hidden', timeout: 5000 });
  await page
    .locator('[data-testid="sidebar"] .nav-link')
    .filter({ hasText: /^总览$/ })
    .click();
  await page.locator('[data-testid="dashboard"]').waitFor({ state: 'visible', timeout: 5000 });
  await settleText(page.locator('.dash-greeting'), 'Niu & Luo');
  const expectedDefaultDays = daysBetweenKeys(await browserTodayKey(page), DEFAULT_TARGET);

  await checkText(ctx, page.locator('.dash-greeting'), /Niu & Luo/, '恢复默认设置后问候回到 Niu & Luo');
  await checkText(ctx, page.locator('.profile-copy strong'), /^Niu & Luo$/, '恢复默认设置后顶栏昵称回到 Niu & Luo');
  await checkText(ctx, page.locator('.dash-day-status'), /今日清单\s*2\s*\/\s*5/, '恢复默认设置后今日清单仍为 2 / 5');
  await checkText(ctx, page.locator('[data-testid="plan-vocab"]'), /8\s*\/\s*20\s*词/, '恢复默认设置后 plan-vocab 8 / 20 词');
  await checkText(ctx, page.locator('.countdown-date'), DEFAULT_TARGET_CN, '恢复默认设置后倒计时日期回到 ' + DEFAULT_TARGET_CN);
  await checkText(ctx, page.locator('.countdown-number'), new RegExp(`^${expectedDefaultDays}\\s*天$`), `恢复默认设置后倒计时 ${expectedDefaultDays} 天`);
  await checkVisible(ctx, page.locator('.demo-chip'), true, '恢复默认设置后仍为示例状态');
  await checkState(
    ctx,
    (state) =>
      state?.name === 'Niu & Luo' &&
      state?.targetDate === DEFAULT_TARGET &&
      state?.dailyWordGoal === 20 &&
      state?.isDemo === true &&
      state?.activity?.length === 14 &&
      state?.readingResults?.r3 === undefined &&
      state?.listeningResults?.l3 === undefined &&
      Object.keys(state?.writingDrafts ?? {}).length === 0,
    '恢复默认设置后 localStorage：默认昵称/目标日/词量 + 示例进度，且旧 r3/l3/w1/t1 记录已被示例覆盖',
  );

  await reloadPage(ctx, 'dashboard');
  await checkText(ctx, page.locator('.dash-greeting'), /Niu & Luo/, '刷新后默认昵称持久化');
  await checkText(ctx, page.locator('[data-testid="plan-vocab"]'), /8\s*\/\s*20\s*词/, '刷新后默认每日词量 20 持久化');
  await checkText(ctx, page.locator('.countdown-date'), DEFAULT_TARGET_CN, '刷新后默认目标日持久化');
  await checkVisible(ctx, page.locator('.demo-chip'), true, '刷新后示例状态保持');
  await shot(ctx, '20-final-demo-default');

  /* 最终回归：示例恢复后，之前完成的 l3/r3/w1 记录均已清除 */
  await gotoPage(ctx, 'reading', 'reading-list');
  await checkCount(ctx, page.locator('.reading-card.is-done'), 2, '示例恢复后阅读仅 2 篇已完成');
  await checkText(ctx, page.locator('[data-testid="reading-card-r3"]'), /还没开始/, '示例恢复后 r3 回到「还没开始」');
  await checkText(ctx, page.locator('[data-testid="reading-card-r1"]'), /最佳\s*4\s*\/\s*5\s*题/, '示例恢复后 r1 仍为最佳 4 / 5 题');

  await gotoPage(ctx, 'listening', 'listening-list');
  await checkCount(ctx, page.locator('.listening-row.is-done'), 2, '示例恢复后听力仅 2 篇已完成');
  await checkText(ctx, page.locator('[data-testid="listening-card-l3"]'), /开始精听/, '示例恢复后 l3 回到「开始精听」');

  await gotoPage(ctx, 'writing/w1', 'writing-page');
  await checkValue(ctx, page.locator('[data-testid="writing-editor"]'), '', '示例恢复后 w1 草稿清空');
  await checkCount(ctx, page.locator('[data-testid="writing-tab-w1"] .prompt-tab-done'), 0, '示例恢复后 w1 不再显示已完成');
}

/* ------------------------------------------------------------------ */
/* 用例：移动端（390×844）                                              */
/* ------------------------------------------------------------------ */

async function test14(ctx) {
  const { page } = ctx;
  await gotoPage(ctx, 'overview', 'dashboard');
  const openBtn = page.locator('[data-testid="open-sidebar"]');
  const sidebar = page.locator('[data-testid="sidebar"]');

  await checkVisible(ctx, openBtn, true, '390px 宽度下显示「打开导航」按钮');
  await checkClass(ctx, sidebar, 'is-open', false, '移动端初始抽屉关闭');
  await checkVisible(ctx, sidebar, false, '移动端初始侧边栏不可见');
  await checkNoOverflow(ctx, '总览');
  await shot(ctx, 'mobile-01-overview');

  /* 打开抽屉：遮罩、导航项、截图 */
  await openBtn.click();
  await sidebar.waitFor({ state: 'visible', timeout: 4000 });
  await checkClass(ctx, sidebar, 'is-open', true, '点击 open-sidebar 打开抽屉');
  await checkVisible(ctx, page.locator('.sidebar-backdrop'), true, '抽屉打开后出现遮罩');
  const navLabels = (await page.locator('[data-testid="sidebar"] .nav-link').allInnerTexts()).map(norm);
  ctx.check(
    navLabels.join('|') === '总览|词汇|听力|阅读|写作|翻译|学习报告',
    `移动端抽屉 7 个导航项完整（实际 ${navLabels.join('|')}）`,
  );
  await shot(ctx, 'mobile-02-drawer', { fullPage: false });

  /* Esc 关闭抽屉 */
  await page.keyboard.press('Escape');
  await sidebar.waitFor({ state: 'hidden', timeout: 4000 });
  await checkClass(ctx, sidebar, 'is-open', false, '按 Esc 关闭移动端抽屉');
  await checkCount(ctx, page.locator('.sidebar-backdrop'), 0, 'Esc 关闭后遮罩移除');

  /* 点击遮罩关闭抽屉 */
  await openBtn.click();
  await sidebar.waitFor({ state: 'visible', timeout: 4000 });
  await page.locator('.sidebar-backdrop').click({ position: { x: 355, y: 420 } });
  await sidebar.waitFor({ state: 'hidden', timeout: 4000 });
  await checkClass(ctx, sidebar, 'is-open', false, '点击遮罩关闭移动端抽屉');
  await checkCount(ctx, page.locator('.sidebar-backdrop'), 0, '点击遮罩关闭后遮罩移除');

  /* 抽屉导航 → 词汇 */
  await openBtn.click();
  await sidebar.waitFor({ state: 'visible', timeout: 4000 });
  await page
    .locator('[data-testid="sidebar"] .nav-link')
    .filter({ hasText: /^词汇$/ })
    .click();
  await page.locator('[data-testid="vocabulary-page"]').waitFor({ state: 'visible', timeout: 6000 });
  await checkHash(ctx, '#/vocabulary', '移动端抽屉导航到词汇');
  await sidebar.waitFor({ state: 'hidden', timeout: 4000 });
  await checkNoOverflow(ctx, '词汇（闪卡）');
  await shot(ctx, 'mobile-03-vocab');

  await page.locator('[data-testid="vocab-tab-list"]').click();
  await page.locator('[data-testid="list-panel"]').waitFor({ state: 'visible', timeout: 5000 });
  await checkCount(ctx, page.locator('[data-testid^="word-row-"]'), 12, '移动端词库显示 12 行');
  await checkNoOverflow(ctx, '词汇（词库列表）');
  await shot(ctx, 'mobile-04-vocab-list');

  /* 抽屉导航 → 阅读 */
  await openBtn.click();
  await sidebar.waitFor({ state: 'visible', timeout: 4000 });
  await page
    .locator('[data-testid="sidebar"] .nav-link')
    .filter({ hasText: /^阅读$/ })
    .click();
  await page.locator('[data-testid="reading-list"]').waitFor({ state: 'visible', timeout: 6000 });
  await checkHash(ctx, '#/reading', '移动端抽屉导航到阅读');
  await sidebar.waitFor({ state: 'hidden', timeout: 4000 });
  await checkNoOverflow(ctx, '阅读列表');
  await shot(ctx, 'mobile-05-reading');

  /* 其余核心页面 + 练习页：逐页检查横向溢出 */
  const pagesToCheck = [
    ['listening', 'listening-list', '听力列表'],
    ['listening/l3', 'listening-practice', '听力练习 l3'],
    ['writing', 'writing-page', '写作'],
    ['translation', 'translation-page', '翻译'],
    ['report', 'report-page', '学习报告'],
    ['reading/r3', 'reading-practice', '阅读练习 r3'],
  ];
  for (const [hash, testId, label] of pagesToCheck) {
    await gotoPage(ctx, hash, testId);
    await checkNoOverflow(ctx, label);
    if (hash === 'report') {
      await shot(ctx, 'mobile-06-report');
    }
  }
}

/* ------------------------------------------------------------------ */
/* 运行器                                                               */
/* ------------------------------------------------------------------ */

const desktopTests = [
  ['T01 总览与桌面导航（示例初始状态）', test01],
  ['T02 词汇：闪卡翻面 / 评估 / 跳过', test02],
  ['T03 词汇：词库搜索 / 筛选 / 分页 / 空状态 / 复习入口', test03],
  ['T04 词汇：自测 10 题 / 反馈 / 结果 / 重测 / 退出', test04],
  ['T05 听力：l3 原文 / 作答 / 提交 / 解析 / 最佳分 / 重做', test05],
  ['T06 阅读：r3 作答 / 提交 / 解析 / 最佳分 / 重试', test06],
  ['T07 写作：w1 词数拦截 / 提交 / 范文 / 持久化 / w2 草稿', test07],
  ['T08 翻译：t1 词数拦截 / 参考译文 / 提交 / 持久化', test08],
  ['T09 学习报告：指标 / 技能 / 徽章 / 时间线 / 导出', test09],
  ['T10 总览联动：完成 l3/r3/w1/t1 后的清单与统计', test10],
  ['T11 设置：打开关闭 / 改名 / 目标日 / 日词量 / 持久化', test11],
  ['T12 清空进度：全新状态 / 空报告 / 空词库 / 草稿清零', test12],
  ['T13 载入示例：示例报告 / 恢复默认设置 / 最终回归', test13],
];

const mobileTests = [['T14 移动端 390×844：抽屉导航 / 无横向溢出', test14]];

function createSuite(name, page) {
  const suite = {
    name,
    page,
    rawErrors: [],
    ttsWarnings: [],
    results: [],
  };
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    suite.rawErrors.push({
      kind: 'console',
      text: message.text(),
      location: message.location(),
    });
  });
  page.on('pageerror', (error) => {
    suite.rawErrors.push({
      kind: 'pageerror',
      text: error?.message ?? String(error),
      stack: (error?.stack ?? '').split('\n').slice(0, 4).join('\n'),
    });
  });
  return suite;
}

function drainErrors(suite) {
  const fresh = suite.rawErrors.splice(0);
  const real = [];
  const ignored = [];
  for (const item of fresh) {
    if (IGNORED_ERROR_PATTERNS.some((pattern) => pattern.test(item.text))) {
      ignored.push(item);
      suite.ttsWarnings.push(item);
    } else {
      real.push(item);
    }
  }
  return { real, ignored };
}

function createCtx(suite, name, index) {
  return {
    suite,
    page: suite.page,
    name,
    index,
    checks: 0,
    failures: [],
    notes: [],
    screenshots: [],
    error: null,
    check(condition, message) {
      this.checks += 1;
      if (!condition) this.fail(message);
    },
    fail(message) {
      this.failures.push(message);
      console.log(`    ✗ ${message}`);
    },
    note(message) {
      this.notes.push(message);
      console.log(`    ℹ ${message}`);
    },
  };
}

function slugify(name) {
  return name
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

async function runTest(suite, index, name, fn) {
  const ctx = createCtx(suite, name, index);
  drainErrors(suite); // 丢弃上一个用例遗留（若有）
  console.log(`\n▶ [${suite.name}] ${name}`);
  const started = Date.now();
  let hardError = null;
  try {
    await fn(ctx);
  } catch (error) {
    hardError = error;
  }
  await suite.page.waitForTimeout(120).catch(() => {});
  const { real, ignored } = drainErrors(suite);
  for (const item of ignored) {
    ctx.note(`已过滤可解释的 TTS/自动播放控制台错误：${item.kind}: ${item.text}`);
  }
  if (real.length > 0) {
    ctx.fail(
      `控制台/pageerror 非空（${real.length} 条）：${real
        .map((item) => `${item.kind}: ${item.text}`)
        .join(' | ')}`,
    );
  }
  if (hardError) {
    const message = hardError?.message ?? String(hardError);
    const stack = (hardError?.stack ?? '').split('\n').slice(0, 5).join('\n');
    ctx.fail(`用例中断：${message.split('\n').slice(0, 4).join(' | ')}`);
    ctx.error = `${message}\n${stack}`;
  }
  const failed = ctx.failures.length > 0 || Boolean(hardError);
  let failureScreenshot = null;
  if (failed) {
    try {
      const file = path.join(
        FAIL_DIR,
        `${String(index + 1).padStart(2, '0')}-${slugify(name)}.png`,
      );
      await suite.page.screenshot({ path: file, fullPage: false, animations: 'disabled' });
      failureScreenshot = path.relative(path.join(__dirname, '..'), file).split(path.sep).join('/');
      console.log(`    🖼 失败截图：${failureScreenshot}`);
    } catch {
      /* ignore screenshot failure */
    }
  }
  const durationMs = Date.now() - started;
  const entry = {
    suite: suite.name,
    name,
    status: failed ? 'failed' : 'passed',
    durationMs,
    checks: ctx.checks,
    failures: ctx.failures,
    notes: ctx.notes,
    error: ctx.error,
    consoleErrors: real,
    screenshots: ctx.screenshots,
    failureScreenshot,
  };
  suite.results.push(entry);
  if (failed) {
    console.log(`✗ ${name} — ${ctx.checks} 项检查，${ctx.failures.length} 项失败，${durationMs}ms`);
  } else {
    console.log(`✓ ${name} — ${ctx.checks} 项检查全部通过，${durationMs}ms`);
  }
  return entry;
}

async function main() {
  const startedAt = new Date().toISOString();
  const runStart = Date.now();
  const allResults = [];
  const ttsWarnings = [];
  let browser = null;
  let launchError = null;
  let fatalError = null;
  let desktopContext = null;
  let mobileContext = null;

  try {
    browser = await chromium.launch({ executablePath: EDGE, headless: HEADLESS });
  } catch (error) {
    launchError = error;
    console.error('\n✗ 无法启动 Edge（playwright-core）。');
    console.error(`  executablePath: ${EDGE}`);
    console.error(`  错误: ${String(error?.message ?? error).split('\n').slice(0, 7).join('\n')}`);
    if (/EPERM|EACCES|spawn/i.test(String(error?.message ?? error))) {
      console.error('  原因很可能是沙箱禁止创建子进程（spawn EPERM）。');
      console.error('  请改由具备进程启动权限的终端 / 会话执行，不要在受限沙箱中反复重试：');
      console.error('    cd CET-4 && node tests/e2e.mjs        （或 npm run test:e2e）');
      console.error('    node CET-4/tests/e2e.mjs             （在工作区根目录）');
    }
  }

  if (!launchError) {
    try {
      /* ------------------------- 桌面端 ------------------------- */
      desktopContext = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        deviceScaleFactor: 1,
        locale: 'zh-CN',
        timezoneId: 'Asia/Shanghai',
        acceptDownloads: true,
      });
      const desktopPage = await desktopContext.newPage();
      desktopPage.setDefaultTimeout(TIMEOUT);
      const desktopSuite = createSuite('desktop', desktopPage);
      for (let i = 0; i < desktopTests.length; i += 1) {
        const [name, fn] = desktopTests[i];
        const entry = await runTest(desktopSuite, i, name, fn);
        allResults.push(entry);
      }
      ttsWarnings.push(...desktopSuite.ttsWarnings);
      await desktopContext.close().catch(() => {});
      desktopContext = null;

      /* ------------------------- 移动端 ------------------------- */
      mobileContext = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        locale: 'zh-CN',
        timezoneId: 'Asia/Shanghai',
        acceptDownloads: true,
      });
      const mobilePage = await mobileContext.newPage();
      mobilePage.setDefaultTimeout(TIMEOUT);
      const mobileSuite = createSuite('mobile', mobilePage);
      for (let i = 0; i < mobileTests.length; i += 1) {
        const [name, fn] = mobileTests[i];
        const entry = await runTest(mobileSuite, i + desktopTests.length, name, fn);
        allResults.push(entry);
      }
      ttsWarnings.push(...mobileSuite.ttsWarnings);
      await mobileContext.close().catch(() => {});
      mobileContext = null;
    } catch (error) {
      fatalError = error;
      console.error('\n✗ 测试运行器异常：', error?.message ?? error);
      if (error?.stack) console.error(error.stack.split('\n').slice(0, 8).join('\n'));
    }
  }

  if (browser) await browser.close().catch(() => {});

  const finishedAt = new Date().toISOString();
  const summary = {
    total: allResults.length,
    passed: allResults.filter((entry) => entry.status === 'passed').length,
    failed: allResults.filter((entry) => entry.status === 'failed').length,
    checks: allResults.reduce((total, entry) => total + entry.checks, 0),
    failedChecks: allResults.reduce((total, entry) => total + entry.failures.length, 0),
    screenshots: allResults.reduce((total, entry) => total + entry.screenshots.length, 0),
  };
  const status = launchError
    ? 'launch-failed'
    : fatalError || summary.failed > 0
      ? 'failed'
      : 'passed';
  const report = {
    status,
    startedAt,
    finishedAt,
    durationMs: Date.now() - runStart,
    baseUrl: BASE,
    edgePath: EDGE,
    headless: HEADLESS,
    viewport: { desktop: '1440x1000', mobile: '390x844' },
    timezone: 'Asia/Shanghai',
    locale: 'zh-CN',
    summary,
    ttsWarnings: ttsWarnings.map((item) => ({ kind: item.kind, text: item.text })),
    launchError: launchError ? String(launchError?.message ?? launchError).split('\n').slice(0, 6).join('\n') : null,
    fatalError: fatalError ? String(fatalError?.message ?? fatalError) : null,
    tests: allResults,
  };
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');

  console.log('\n================ 测试汇总 ================');
  for (const entry of allResults) {
    const mark = entry.status === 'passed' ? '✓' : '✗';
    console.log(
      `${mark} [${entry.suite}] ${entry.name} — ${entry.checks} 项检查${entry.failures.length ? `，${entry.failures.length} 项失败` : ''}`,
    );
  }
  if (launchError) {
    console.log('状态：launch-failed（浏览器未启动，未执行任何用例）');
  } else {
    console.log(
      `状态：${status}；用例 ${summary.passed} 通过 / ${summary.failed} 失败（共 ${summary.total}）；检查 ${summary.checks} 项，失败 ${summary.failedChecks} 项；截图 ${summary.screenshots} 张`,
    );
  }
  console.log(`结果 JSON：${REPORT_PATH}`);
  console.log(`截图目录：${QA_DIR}`);
  if (ttsWarnings.length > 0) {
    console.log(`已过滤 TTS/自动播放控制台错误 ${ttsWarnings.length} 条（详见 last-run.json）`);
  }

  process.exitCode = status === 'passed' ? 0 : status === 'launch-failed' ? 2 : 1;
}

await main();
