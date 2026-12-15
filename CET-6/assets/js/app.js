/* CET-6 学习工作台 · 应用核心
   纯静态、离线可用：不依赖任何网络资源或第三方库。 */
(function () {
  'use strict';

  // =========================================================================
  // 数据与常量
  // =========================================================================
  const WORDS = Array.isArray(window.CET6_WORDS) ? window.CET6_WORDS : [];
  const WORD_MAP = new Map(WORDS.map(function (w) { return [w.id, w]; }));
  const LISTENING = Array.isArray(window.CET6_LISTENING) ? window.CET6_LISTENING : [];
  const READING = Array.isArray(window.CET6_READING) ? window.CET6_READING : [];
  const WRITING = Array.isArray(window.CET6_WRITING) ? window.CET6_WRITING : [];
  const TRANSLATION = Array.isArray(window.CET6_TRANSLATION) ? window.CET6_TRANSLATION : [];

  const ROUTES = [
    { id: 'home', label: '今日总览', icon: 'home' },
    { id: 'vocab', label: '词汇', icon: 'book' },
    { id: 'listening', label: '听力', icon: 'headphones' },
    { id: 'reading', label: '阅读', icon: 'file-text' },
    { id: 'writing', label: '写作', icon: 'pen' },
    { id: 'translation', label: '翻译', icon: 'languages' },
    { id: 'record', label: '学习记录', icon: 'chart' }
  ];
  const ROUTE_MAP = new Map(ROUTES.map(function (r) { return [r.id, r]; }));

  const LOG_KINDS = ['words', 'listening', 'reading', 'writing', 'translation'];
  const STATUS_INFO = {
    new: { label: '未学' },
    learning: { label: '学习中' },
    known: { label: '已掌握' },
    mastered: { label: '熟练' }
  };
  const WORD_FILTERS = [
    { id: 'all', label: '全部' },
    { id: 'new', label: '未学' },
    { id: 'learning', label: '学习中' },
    { id: 'mastered', label: '已掌握' },
    { id: 'favorite', label: '收藏' }
  ];
  const TAG_CLASS = { '核心': 'core', '阅读': 'reading', '写作': 'writing', '学术': 'academic' };
  const TTS_RATES = [0.8, 1, 1.15];
  const STORE_KEY = 'cet6-workbench:v1';
  const BASE_TITLE = 'CET-6 学习工作台';
  const RING_RADIUS = 68;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
  const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

  // =========================================================================
  // DOM 引用
  // =========================================================================
  const viewEl = document.getElementById('view');
  const navEl = document.getElementById('nav');
  const sidebarBottomEl = document.getElementById('sidebar-bottom');
  const modalRootEl = document.getElementById('modal-root');
  const toastRootEl = document.getElementById('toast-root');
  const importFileEl = document.getElementById('import-file');
  const focusFabEl = document.getElementById('focus-fab');
  const focusFabLabelEl = document.getElementById('focus-fab-label');
  const focusFabTimeEl = document.getElementById('focus-fab-time');
  const focusPanelEl = document.getElementById('focus-panel');
  const focusTimeEl = document.getElementById('focus-time');
  const focusStatusEl = document.getElementById('focus-status');
  const focusProgressBarEl = document.getElementById('focus-progress-bar');
  const focusPrimaryEl = document.getElementById('focus-primary');
  const focusResetEl = document.getElementById('focus-reset');
  const drawerBackdropEl = document.getElementById('drawer-backdrop');
  const menuToggleEl = document.getElementById('menu-toggle');
  const storageWarningEl = document.getElementById('storage-warning');

  // =========================================================================
  // 运行时变量
  // =========================================================================
  let state = null;
  let currentRoute = 'home';
  let storageAvailable = canUseStorage();
  let saveTimer = null;
  let vocabSession = null;
  let wordListUI = { query: '', filter: 'all', limit: 24 };
  let modalOpen = false;
  let lastFocusedBeforeModal = null;
  let focusPanelOpen = false;
  let focusIntervalId = null;
  let editorSaveTimer = null;
  let audioContext = null;
  let enterTimer = null;
  const ttsPlayer = { active: false, setId: null, index: 0, rate: 1, token: 0 };

  // =========================================================================
  // 通用工具
  // =========================================================================
  function $(selector, root) { return (root || document).querySelector(selector); }
  function $$(selector, root) { return Array.from((root || document).querySelectorAll(selector)); }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function icon(name) {
    return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }

  function pad2(number) { return String(number).padStart(2, '0'); }
  function clamp(number, min, max) { return Math.min(max, Math.max(min, number)); }
  function isPlainObject(value) { return !!value && typeof value === 'object' && !Array.isArray(value); }

  function dateKeyFromDate(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }
  function todayKey() { return dateKeyFromDate(new Date()); }
  function parseDateKey(key) {
    const parts = String(key).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  function isValidDateKey(key) {
    if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
    const date = parseDateKey(key);
    if (Number.isNaN(date.getTime())) return false;
    return dateKeyFromDate(date) === key;
  }
  function dateUTC(key) {
    const parts = String(key).split('-').map(Number);
    return Date.UTC(parts[0], parts[1] - 1, parts[2]);
  }
  function addDays(key, amount) {
    const date = parseDateKey(key);
    date.setDate(date.getDate() + amount);
    return dateKeyFromDate(date);
  }
  function daysBetween(fromKey, toKey) {
    return Math.round((dateUTC(toKey) - dateUTC(fromKey)) / 86400000);
  }
  function startOfWeekKey(key) {
    const date = parseDateKey(key);
    const offset = (date.getDay() + 6) % 7;
    return addDays(key, -offset);
  }
  function formatDateLong(key) {
    const date = parseDateKey(key);
    return (date.getMonth() + 1) + ' 月 ' + date.getDate() + ' 日 · 周' + WEEKDAYS[date.getDay()];
  }
  function formatDateDot(key) {
    const date = parseDateKey(key);
    return date.getFullYear() + '.' + pad2(date.getMonth() + 1) + '.' + pad2(date.getDate());
  }
  function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 5) return '夜深了';
    if (hour < 9) return '早上好';
    if (hour < 12) return '上午好';
    if (hour < 14) return '中午好';
    if (hour < 18) return '下午好';
    return '晚上好';
  }
  function countEnglishWords(text) {
    const matches = String(text || '').match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g);
    return matches ? matches.length : 0;
  }
  function formatClock(totalSeconds) {
    const seconds = Math.max(0, Math.ceil(totalSeconds));
    return pad2(Math.floor(seconds / 60)) + ':' + pad2(seconds % 60);
  }
  function formatTimeMinutes(minutes) {
    if (!minutes) return '0 分钟';
    if (minutes < 60) return minutes + ' 分钟';
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest ? hours + ' 小时 ' + rest + ' 分钟' : hours + ' 小时';
  }

  // =========================================================================
  // 初始状态与持久化
  // =========================================================================
  function canUseStorage() {
    try {
      const testKey = '__cet6_storage_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch (error) {
      return false;
    }
  }

  function nthWeekdayOfMonth(year, monthIndex, weekday, nth) {
    const first = new Date(year, monthIndex, 1);
    const offset = (weekday - first.getDay() + 7) % 7;
    return new Date(year, monthIndex, 1 + offset + (nth - 1) * 7);
  }

  function computeDefaultExamDate() {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (let year = now.getFullYear(); year <= now.getFullYear() + 2; year += 1) {
      const months = [5, 11];
      for (const month of months) {
        const date = nthWeekdayOfMonth(year, month, 6, 3);
        if (date >= todayStart) return dateKeyFromDate(date);
      }
    }
    return dateKeyFromDate(new Date(now.getFullYear() + 1, 5, 1));
  }

  function createEmptyActivity() {
    return { minutes: 0, words: 0, listening: 0, reading: 0, writing: 0, translation: 0 };
  }

  function createDefaultState() {
    return {
      version: 1,
      settings: { name: '同学', dailyWords: 15, examDate: computeDefaultExamDate() },
      vocab: {},
      activity: {},
      logs: {},
      listening: {},
      reading: {},
      writing: {},
      translation: {},
      sessions: [],
      focus: { preset: 25, duration: 1500, remaining: 1500, running: false, endsAt: null, startedAt: null },
      meta: { createdAt: Date.now() },
      ui: {
        vocabMode: 'cards',
        listeningId: LISTENING[0] ? LISTENING[0].id : null,
        readingId: READING[0] ? READING[0].id : null,
        writingId: WRITING[0] ? WRITING[0].id : null,
        translationId: TRANSLATION[0] ? TRANSLATION[0].id : null,
        listeningRate: 1
      }
    };
  }

  function sanitizeActivity(raw) {
    const output = {};
    if (!isPlainObject(raw)) return output;
    Object.keys(raw).forEach(function (key) {
      if (!isValidDateKey(key) || !isPlainObject(raw[key])) return;
      const source = raw[key];
      const entry = createEmptyActivity();
      entry.minutes = Math.max(0, Math.round(Number(source.minutes) || 0));
      LOG_KINDS.forEach(function (kind) {
        entry[kind] = Math.max(0, Math.round(Number(source[kind]) || 0));
      });
      output[key] = entry;
    });
    return output;
  }

  function sanitizeLogs(raw) {
    const output = {};
    if (!isPlainObject(raw)) return output;
    Object.keys(raw).forEach(function (key) {
      if (!isValidDateKey(key) || !isPlainObject(raw[key])) return;
      const source = raw[key];
      const entry = {};
      LOG_KINDS.forEach(function (kind) {
        const items = Array.isArray(source[kind]) ? source[kind].filter(function (item) { return typeof item === 'string'; }) : [];
        entry[kind] = Array.from(new Set(items));
      });
      output[key] = entry;
    });
    return output;
  }

  function sanitizeVocab(raw) {
    const output = {};
    if (!isPlainObject(raw)) return output;
    WORDS.forEach(function (word) {
      const source = raw[word.id];
      if (!isPlainObject(source)) return;
      const status = ['new', 'learning', 'known', 'mastered'].indexOf(source.status) >= 0 ? source.status : 'new';
      const lastRating = ['again', 'hard', 'good'].indexOf(source.lastRating) >= 0 ? source.lastRating : null;
      output[word.id] = {
        status: status,
        streak: clamp(Math.round(Number(source.streak) || 0), 0, 50),
        reps: Math.max(0, Math.round(Number(source.reps) || 0)),
        favorite: Boolean(source.favorite),
        due: isValidDateKey(source.due) ? source.due : null,
        lastSeen: isValidDateKey(source.lastSeen) ? source.lastSeen : null,
        lastRating: lastRating
      };
    });
    return output;
  }

  function sanitizeListening(raw) {
    const output = {};
    if (!isPlainObject(raw)) return output;
    LISTENING.forEach(function (set) {
      const source = raw[set.id];
      if (!isPlainObject(source)) return;
      const answers = {};
      if (isPlainObject(source.answers)) {
        set.questions.forEach(function (question, index) {
          const chosen = Number(source.answers[index]);
          if (Number.isInteger(chosen) && chosen >= 0 && chosen < question.options.length) answers[index] = chosen;
        });
      }
      output[set.id] = { answers: answers, submitted: Boolean(source.submitted), revealed: Boolean(source.revealed) };
    });
    return output;
  }

  function sanitizeReading(raw) {
    const output = {};
    if (!isPlainObject(raw)) return output;
    READING.forEach(function (set) {
      const source = raw[set.id];
      if (!isPlainObject(source)) return;
      const answers = {};
      if (isPlainObject(source.answers)) {
        set.questions.forEach(function (question, index) {
          const chosen = Number(source.answers[index]);
          if (Number.isInteger(chosen) && chosen >= 0 && chosen < question.options.length) answers[index] = chosen;
        });
      }
      output[set.id] = { answers: answers, submitted: Boolean(source.submitted) };
    });
    return output;
  }

  function sanitizeWriting(raw) {
    const output = {};
    if (!isPlainObject(raw)) return output;
    WRITING.forEach(function (prompt) {
      const source = raw[prompt.id];
      if (!isPlainObject(source)) return;
      output[prompt.id] = {
        text: typeof source.text === 'string' ? source.text.slice(0, 30000) : '',
        updatedAt: typeof source.updatedAt === 'string' ? source.updatedAt : null
      };
    });
    return output;
  }

  function sanitizeTranslation(raw) {
    const output = {};
    if (!isPlainObject(raw)) return output;
    TRANSLATION.forEach(function (item) {
      const source = raw[item.id];
      if (!isPlainObject(source)) return;
      output[item.id] = {
        text: typeof source.text === 'string' ? source.text.slice(0, 30000) : '',
        updatedAt: typeof source.updatedAt === 'string' ? source.updatedAt : null
      };
    });
    return output;
  }

  function sanitizeSessions(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(function (item) { return isPlainObject(item) && Number.isFinite(Number(item.minutes)); })
      .slice(-300)
      .map(function (item) {
        const minutes = Math.max(1, Math.round(Number(item.minutes)));
        const date = isValidDateKey(item.date) ? item.date : todayKey();
        return {
          id: typeof item.id === 'string' ? item.id : 'focus-' + date + '-' + minutes,
          date: date,
          minutes: minutes,
          preset: Number(item.preset) || 25,
          completedAt: typeof item.completedAt === 'string' && !Number.isNaN(Date.parse(item.completedAt)) ? item.completedAt : null
        };
      });
  }

  function sanitizeState(raw) {
    const base = createDefaultState();
    if (!isPlainObject(raw)) return base;
    const settings = isPlainObject(raw.settings) ? raw.settings : {};
    const name = typeof settings.name === 'string' && settings.name.trim() ? settings.name.trim().slice(0, 20) : base.settings.name;
    let dailyWords = Number(settings.dailyWords);
    if (!Number.isFinite(dailyWords)) dailyWords = base.settings.dailyWords;
    dailyWords = clamp(Math.round(dailyWords), 5, 60);
    const examDate = isValidDateKey(settings.examDate) ? settings.examDate : base.settings.examDate;

    const focusSource = isPlainObject(raw.focus) ? raw.focus : {};
    const preset = [15, 25, 45].indexOf(Number(focusSource.preset)) >= 0 ? Number(focusSource.preset) : 25;
    let duration = Math.round(Number(focusSource.duration) || preset * 60);
    if (duration < 60 || duration > 24 * 3600) duration = preset * 60;
    let remaining = Math.round(Number(focusSource.remaining));
    if (!Number.isFinite(remaining) || remaining < 0) remaining = duration;
    remaining = Math.min(remaining, duration);
    const endsAt = Number(focusSource.endsAt);
    const running = Boolean(focusSource.running) && Number.isFinite(endsAt) && Number(endsAt) > 0;

    const uiSource = isPlainObject(raw.ui) ? raw.ui : {};
    const listeningId = LISTENING.some(function (item) { return item.id === uiSource.listeningId; }) ? uiSource.listeningId : base.ui.listeningId;
    const readingId = READING.some(function (item) { return item.id === uiSource.readingId; }) ? uiSource.readingId : base.ui.readingId;
    const writingId = WRITING.some(function (item) { return item.id === uiSource.writingId; }) ? uiSource.writingId : base.ui.writingId;
    const translationId = TRANSLATION.some(function (item) { return item.id === uiSource.translationId; }) ? uiSource.translationId : base.ui.translationId;
    const rate = TTS_RATES.indexOf(Number(uiSource.listeningRate)) >= 0 ? Number(uiSource.listeningRate) : 1;

    return {
      version: 1,
      settings: { name: name, dailyWords: dailyWords, examDate: examDate },
      vocab: sanitizeVocab(raw.vocab),
      activity: sanitizeActivity(raw.activity),
      logs: sanitizeLogs(raw.logs),
      listening: sanitizeListening(raw.listening),
      reading: sanitizeReading(raw.reading),
      writing: sanitizeWriting(raw.writing),
      translation: sanitizeTranslation(raw.translation),
      sessions: sanitizeSessions(raw.sessions),
      focus: {
        preset: preset,
        duration: duration,
        remaining: running ? remaining : Math.min(remaining, duration),
        running: running,
        endsAt: running ? endsAt : null,
        startedAt: running && Number.isFinite(Number(focusSource.startedAt)) ? Number(focusSource.startedAt) : null
      },
      meta: { createdAt: Number(raw.meta && raw.meta.createdAt) || base.meta.createdAt },
      ui: {
        vocabMode: uiSource.vocabMode === 'list' ? 'list' : 'cards',
        listeningId: listeningId,
        readingId: readingId,
        writingId: writingId,
        translationId: translationId,
        listeningRate: rate
      }
    };
  }

  function loadStateFromStorage() {
    if (!storageAvailable) return createDefaultState();
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return createDefaultState();
      return sanitizeState(JSON.parse(raw));
    } catch (error) {
      return createDefaultState();
    }
  }

  function showStorageWarning() {
    if (storageWarningEl) storageWarningEl.hidden = storageAvailable;
  }

  // 读取上次保存在本机的学习数据。若浏览器禁用了本地存储，则从空白状态开始。
  state = loadStateFromStorage();

  function saveState(immediate) {
    if (!storageAvailable) return;
    const write = function () {
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
      } catch (error) {
        storageAvailable = false;
        showStorageWarning();
      }
    };
    if (immediate) {
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
      write();
      return;
    }
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveTimer = null; write(); }, 180);
  }

  // =========================================================================
  // 学习数据计算
  // =========================================================================
  function getActivity(date) {
    const source = state.activity[date];
    const entry = createEmptyActivity();
    if (isPlainObject(source)) {
      entry.minutes = Math.max(0, Number(source.minutes) || 0);
      LOG_KINDS.forEach(function (kind) { entry[kind] = Math.max(0, Number(source[kind]) || 0); });
    }
    return entry;
  }

  function ensureActivity(date) {
    if (!isPlainObject(state.activity[date])) state.activity[date] = createEmptyActivity();
    const entry = state.activity[date];
    entry.minutes = Math.max(0, Number(entry.minutes) || 0);
    LOG_KINDS.forEach(function (kind) { entry[kind] = Math.max(0, Number(entry[kind]) || 0); });
    return entry;
  }

  function readLog(date) {
    const source = state.logs[date];
    const output = {};
    LOG_KINDS.forEach(function (kind) {
      output[kind] = isPlainObject(source) && Array.isArray(source[kind]) ? source[kind] : [];
    });
    return output;
  }

  function ensureLog(date) {
    if (!isPlainObject(state.logs[date])) state.logs[date] = {};
    const log = state.logs[date];
    LOG_KINDS.forEach(function (kind) {
      if (!Array.isArray(log[kind])) log[kind] = [];
    });
    return log;
  }

  function logHas(date, kind, id) {
    return readLog(date)[kind].indexOf(id) >= 0;
  }

  function isLoggedToday(kind, id) {
    return logHas(todayKey(), kind, id);
  }

  function markDaily(kind, id) {
    const date = todayKey();
    const before = isPlanComplete();
    const log = ensureLog(date);
    if (log[kind].indexOf(id) >= 0) return false;
    log[kind].push(id);
    const activity = ensureActivity(date);
    activity[kind] = (Number(activity[kind]) || 0) + 1;
    saveState();
    const after = isPlanComplete();
    if (!before && after) {
      setTimeout(function () {
        toast('今日计划全部完成，漂亮！', 'success');
        celebrate();
      }, 380);
    }
    return true;
  }

  function getVocabCounts() {
    const counts = { new: 0, learning: 0, known: 0, mastered: 0, favorite: 0, total: WORDS.length };
    WORDS.forEach(function (word) {
      const record = getWordRec(word.id);
      const status = record && STATUS_INFO[record.status] ? record.status : 'new';
      counts[status] += 1;
      if (record && record.favorite) counts.favorite += 1;
    });
    counts.studied = counts.learning + counts.known + counts.mastered;
    counts.masteredTotal = counts.known + counts.mastered;
    return counts;
  }

  function getWordRec(wordId) {
    const record = state.vocab[wordId];
    return isPlainObject(record) ? record : null;
  }

  function ensureVocabRec(wordId) {
    if (!isPlainObject(state.vocab[wordId])) {
      state.vocab[wordId] = {
        status: 'new', streak: 0, reps: 0, favorite: false, due: null, lastSeen: null, lastRating: null
      };
    }
    const record = state.vocab[wordId];
    if (!STATUS_INFO[record.status]) record.status = 'new';
    record.streak = Math.max(0, Number(record.streak) || 0);
    record.reps = Math.max(0, Number(record.reps) || 0);
    record.favorite = Boolean(record.favorite);
    record.due = isValidDateKey(record.due) ? record.due : null;
    record.lastSeen = isValidDateKey(record.lastSeen) ? record.lastSeen : null;
    record.lastRating = ['again', 'hard', 'good'].indexOf(record.lastRating) >= 0 ? record.lastRating : null;
    return record;
  }

  function statusFromStreak(streak) {
    if (streak >= 3) return 'mastered';
    if (streak === 2) return 'known';
    return 'learning';
  }

  function getPlanState() {
    const activity = getActivity(todayKey());
    const dailyWords = Math.max(1, Number(state.settings.dailyWords) || 15);
    const outputCount = activity.writing + activity.translation;
    const outputRoute = activity.writing === 0 && activity.translation > 0 ? 'translation' : 'writing';
    const items = [
      {
        key: 'words',
        title: '背单词',
        desc: Math.min(activity.words, dailyWords) + ' / ' + dailyWords + ' 词',
        done: activity.words >= dailyWords,
        route: 'vocab',
        icon: 'book'
      },
      {
        key: 'listening',
        title: '练听力',
        desc: Math.min(activity.listening, 1) + ' / 1 组',
        done: activity.listening >= 1,
        route: 'listening',
        icon: 'headphones'
      },
      {
        key: 'reading',
        title: '做阅读',
        desc: Math.min(activity.reading, 1) + ' / 1 篇',
        done: activity.reading >= 1,
        route: 'reading',
        icon: 'file-text'
      },
      {
        key: 'output',
        title: '写作 / 翻译',
        desc: Math.min(outputCount, 1) + ' / 1 次',
        done: outputCount >= 1,
        route: outputRoute,
        icon: 'pen'
      }
    ];
    return { items: items, done: items.filter(function (item) { return item.done; }).length, total: items.length };
  }

  function isPlanComplete() {
    const plan = getPlanState();
    return plan.done === plan.total;
  }

  function dayHasActivity(source) {
    if (!isPlainObject(source)) return false;
    let has = Number(source.minutes) > 0;
    LOG_KINDS.forEach(function (kind) {
      if (Number(source[kind]) > 0) has = true;
    });
    return has;
  }

  function getStreakInfo() {
    const activeDays = Object.keys(state.activity).filter(function (key) { return dayHasActivity(state.activity[key]); }).sort();
    const daySet = new Set(activeDays);
    let current = 0;
    let cursor = todayKey();
    if (!daySet.has(cursor)) cursor = addDays(cursor, -1);
    while (daySet.has(cursor)) {
      current += 1;
      cursor = addDays(cursor, -1);
    }
    let best = 0;
    let run = 0;
    let previous = null;
    activeDays.forEach(function (key) {
      if (previous && daysBetween(previous, key) === 1) run += 1;
      else run = 1;
      if (run > best) best = run;
      previous = key;
    });
    return { current: current, best: best, days: activeDays.length };
  }

  function sumActivityField(field) {
    return Object.keys(state.activity).reduce(function (total, key) {
      return total + Math.max(0, Number(state.activity[key] && state.activity[key][field]) || 0);
    }, 0);
  }

  function sumTotalMinutes() {
    return Object.keys(state.activity).reduce(function (total, key) {
      return total + Math.max(0, Number(state.activity[key] && state.activity[key].minutes) || 0);
    }, 0);
  }

  function sumTotalExercises() {
    return ['listening', 'reading', 'writing', 'translation'].reduce(function (total, field) {
      return total + sumActivityField(field);
    }, 0);
  }

  function getWeekExercises() {
    const monday = startOfWeekKey(todayKey());
    let total = 0;
    for (let i = 0; i < 7; i += 1) {
      const activity = getActivity(addDays(monday, i));
      total += activity.listening + activity.reading + activity.writing + activity.translation;
    }
    return total;
  }

  function getFocusWeekData() {
    const today = todayKey();
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const key = addDays(today, -i);
      const activity = getActivity(key);
      days.push({
        key: key,
        minutes: activity.minutes,
        label: WEEKDAYS[parseDateKey(key).getDay()],
        isToday: i === 0
      });
    }
    const total = days.reduce(function (sum, day) { return sum + day.minutes; }, 0);
    const max = Math.max.apply(null, days.map(function (day) { return day.minutes; }).concat([1]));
    return { days: days, total: total, max: max };
  }

  function tagClass(tag) { return TAG_CLASS[tag] || 'core'; }
  function statusChip(status) {
    const safeStatus = STATUS_INFO[status] ? status : 'new';
    const info = STATUS_INFO[safeStatus];
    return '<span class="status-chip status-' + safeStatus + '">' + escapeHtml(info.label) + '</span>';
  }

  // =========================================================================
  // 反馈：Toast、弹层、彩纸
  // =========================================================================
  function toast(message, type) {
    const kind = type || 'info';
    const icons = { success: 'check', error: 'x', info: 'info' };
    const item = document.createElement('div');
    item.className = 'toast toast-' + kind;
    item.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    item.innerHTML = '<span class="toast-icon">' + icon(icons[kind] || 'info') + '</span><span>' + escapeHtml(message) + '</span>';
    toastRootEl.appendChild(item);
    const currentToasts = toastRootEl.querySelectorAll('.toast');
    if (currentToasts.length > 3) currentToasts[0].remove();
    requestAnimationFrame(function () { item.classList.add('is-visible'); });
    const lifetime = kind === 'error' ? 4200 : 3000;
    setTimeout(function () {
      item.classList.remove('is-visible');
      setTimeout(function () { item.remove(); }, 260);
    }, lifetime);
  }

  function celebrate() {
    if (!window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#c2542f', '#e3a650', '#2e594c', '#7f9b83', '#f3d9b5'];
    const layer = document.createElement('div');
    layer.className = 'confetti-layer';
    layer.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 34; i += 1) {
      const piece = document.createElement('i');
      piece.style.left = (28 + Math.random() * 44) + 'vw';
      piece.style.top = (18 + Math.random() * 18) + 'vh';
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty('--dx', ((Math.random() - 0.5) * 420).toFixed(0) + 'px');
      piece.style.setProperty('--dy', (180 + Math.random() * 360).toFixed(0) + 'px');
      piece.style.setProperty('--rot', (Math.random() * 720 - 360).toFixed(0) + 'deg');
      piece.style.setProperty('--delay', (Math.random() * 0.25).toFixed(2) + 's');
      piece.style.animationDelay = piece.style.getPropertyValue('--delay');
      if (i % 3 === 0) piece.style.borderRadius = '50%';
      layer.appendChild(piece);
    }
    document.body.appendChild(layer);
    setTimeout(function () { layer.remove(); }, 2300);
  }

  function openModal(options) {
    const opts = options || {};
    closeFocusPanel();
    closeMobileNav();
    modalOpen = true;
    lastFocusedBeforeModal = document.activeElement;
    const sizeClass = opts.size === 'sm' ? ' modal--sm' : (opts.size === 'lg' ? ' modal--lg' : '');
    modalRootEl.innerHTML =
      '<div class="modal-backdrop" data-modal-backdrop>' +
        '<div class="modal' + sizeClass + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
          '<div class="modal-head">' +
            '<div class="modal-head-copy">' +
              '<p class="eyebrow">' + escapeHtml(opts.eyebrow || 'CET-6 WORKBENCH') + '</p>' +
              '<h2 id="modal-title">' + escapeHtml(opts.title || '') + '</h2>' +
              (opts.subtitle ? '<p class="modal-sub">' + escapeHtml(opts.subtitle) + '</p>' : '') +
            '</div>' +
            '<button type="button" class="icon-btn" data-modal-close aria-label="关闭弹窗">' + icon('x') + '</button>' +
          '</div>' +
          '<div class="modal-body">' + (opts.body || '') + '</div>' +
        '</div>' +
      '</div>';
    modalRootEl.classList.add('is-open');
    document.body.classList.add('modal-open');
    $$('[data-modal-close]', modalRootEl).forEach(function (button) {
      button.addEventListener('click', closeModal);
    });
    const backdrop = $('[data-modal-backdrop]', modalRootEl);
    if (backdrop) {
      backdrop.addEventListener('mousedown', function (event) {
        if (event.target === backdrop) closeModal();
      });
    }
    if (typeof opts.onMount === 'function') opts.onMount(modalRootEl.querySelector('.modal'));
    requestAnimationFrame(function () {
      modalRootEl.classList.add('is-visible');
      const modal = modalRootEl.querySelector('.modal');
      if (!modal) return;
      const focusTarget = modal.querySelector('[autofocus], input:not([type="hidden"]), textarea, select, button:not([data-modal-close])') || modal.querySelector('[data-modal-close]') || modal.querySelector('button');
      if (focusTarget) focusTarget.focus();
    });
  }

  function closeModal() {
    if (!modalOpen) return;
    modalOpen = false;
    modalRootEl.classList.remove('is-visible');
    const expected = modalRootEl.innerHTML;
    setTimeout(function () {
      if (modalOpen) return;
      modalRootEl.classList.remove('is-open');
      if (modalRootEl.innerHTML === expected) modalRootEl.innerHTML = '';
      document.body.classList.remove('modal-open');
    }, 190);
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      try { lastFocusedBeforeModal.focus({ preventScroll: true }); } catch (error) { /* ignore */ }
    }
    lastFocusedBeforeModal = null;
  }

  function trapModalFocus(event) {
    const modal = modalRootEl.querySelector('.modal');
    if (!modal) return;
    const focusable = $$('a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])', modal)
      .filter(function (element) { return element.offsetParent !== null; });
    if (!focusable.length) {
      event.preventDefault();
      modal.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!modal.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
      return;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function confirmDialog(options) {
    const opts = options || {};
    openModal({
      eyebrow: opts.eyebrow || 'PLEASE CONFIRM',
      title: opts.title || '请确认',
      size: 'sm',
      body:
        '<p class="confirm-text">' + escapeHtml(opts.message || '') + '</p>' +
        '<div class="modal-actions">' +
          '<button type="button" class="btn btn-outline" data-modal-close>' + escapeHtml(opts.cancelText || '取消') + '</button>' +
          '<button type="button" class="btn ' + (opts.tone === 'danger' ? 'btn-danger' : 'btn-primary') + '" id="confirm-action">' + escapeHtml(opts.confirmText || '确认') + '</button>' +
        '</div>'
    });
    const confirmButton = document.getElementById('confirm-action');
    if (confirmButton) {
      confirmButton.addEventListener('click', function () {
        closeModal();
        if (typeof opts.onConfirm === 'function') opts.onConfirm();
      });
      confirmButton.focus();
    }
  }

  function openSettings() {
    const settings = state.settings;
    openModal({
      eyebrow: 'PREFERENCES',
      title: '学习设置',
      subtitle: '调整节奏，让计划更适合现在的你。',
      size: 'sm',
      body:
        '<form id="settings-form" class="settings-form" novalidate>' +
          '<label class="field">' +
            '<span class="field-label">你的称呼</span>' +
            '<input class="input" id="settings-name" type="text" maxlength="20" value="' + escapeHtml(settings.name) + '" autocomplete="off" required>' +
          '</label>' +
          '<label class="field">' +
            '<span class="field-label">每日词汇目标</span>' +
            '<span class="input-with-suffix"><input class="input" id="settings-daily" type="number" min="5" max="60" step="5" value="' + settings.dailyWords + '" required><span>词 / 天</span></span>' +
            '<small class="field-hint">建议每天 15–25 词，重在持续，而不是一次学很多。</small>' +
          '</label>' +
          '<label class="field">' +
            '<span class="field-label">目标考试日</span>' +
            '<input class="input" id="settings-exam" type="date" value="' + escapeHtml(settings.examDate) + '" required>' +
            '<small class="field-hint">默认按每年 6 月、12 月的第三个周六估算，请以学校或官方通知为准。</small>' +
          '</label>' +
          '<div class="modal-actions">' +
            '<button type="button" class="btn btn-outline" data-modal-close>取消</button>' +
            '<button type="submit" class="btn btn-primary">保存设置</button>' +
          '</div>' +
        '</form>'
    });
    const form = document.getElementById('settings-form');
    if (!form) return;
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const nameInput = document.getElementById('settings-name');
      const dailyInput = document.getElementById('settings-daily');
      const examInput = document.getElementById('settings-exam');
      const name = (nameInput.value || '').trim().slice(0, 20) || '同学';
      const daily = Number(dailyInput.value);
      const exam = examInput.value;
      if (!Number.isFinite(daily) || daily < 5 || daily > 60 || Math.round(daily) !== daily) {
        toast('每日词汇目标请填写 5–60 之间的整数。', 'error');
        dailyInput.focus();
        return;
      }
      if (!isValidDateKey(exam)) {
        toast('请选择一个有效的目标考试日。', 'error');
        examInput.focus();
        return;
      }
      const previousDaily = state.settings.dailyWords;
      state.settings.name = name;
      state.settings.dailyWords = daily;
      state.settings.examDate = exam;
      if (previousDaily !== daily) vocabSession = null;
      saveState(true);
      closeModal();
      renderRoute({ scroll: false });
      toast('设置已保存。', 'success');
    });
  }

  // =========================================================================
  // 数据导入 / 导出 / 重置
  // =========================================================================
  function exportData() {
    const snapshot = JSON.parse(JSON.stringify(state));
    if (snapshot.focus.running) {
      snapshot.focus.remaining = Math.max(0, getFocusRemaining());
    }
    snapshot.focus.running = false;
    snapshot.focus.endsAt = null;
    snapshot.focus.startedAt = null;
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cet6-workbench-backup-' + todayKey() + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
    toast('备份文件已导出。', 'success');
  }

  function handleImportFile() {
    const file = importFileEl.files && importFileEl.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      importFileEl.value = '';
      let parsed;
      try {
        parsed = JSON.parse(String(reader.result || ''));
      } catch (error) {
        toast('无法解析这个文件，请确认它是 JSON 备份文件。', 'error');
        return;
      }
      if (!isPlainObject(parsed) || !isPlainObject(parsed.settings) || !isPlainObject(parsed.vocab)) {
        toast('这看起来不是本工作台的备份文件。', 'error');
        return;
      }
      confirmDialog({
        eyebrow: 'IMPORT BACKUP',
        title: '导入这份备份？',
        message: '导入后会覆盖当前浏览器里的学习记录、学习设置和草稿，且无法撤销。建议先导出一份当前数据。',
        confirmText: '覆盖并导入',
        cancelText: '暂不导入',
        tone: 'danger',
        onConfirm: function () {
          const imported = sanitizeState(parsed);
          imported.focus.running = false;
          imported.focus.endsAt = null;
          imported.focus.startedAt = null;
          if (imported.focus.remaining <= 0) imported.focus.remaining = imported.focus.duration;
          if (ttsPlayer.active) stopListeningPlayback(true);
          cancelSpeech();
          clearFocusInterval();
          state = imported;
          vocabSession = null;
          wordListUI = { query: '', filter: 'all', limit: 24 };
          closeFocusPanel();
          saveState(true);
          updateFocusUI();
          renderRoute({ scroll: true, animate: true });
          toast('备份已导入，继续加油。', 'success');
        }
      });
    };
    reader.onerror = function () {
      importFileEl.value = '';
      toast('读取文件失败，请再试一次。', 'error');
    };
    reader.readAsText(file);
  }

  function resetAllData() {
    confirmDialog({
      eyebrow: 'RESET DATA',
      title: '清空所有学习数据？',
      message: '词汇进度、练习记录、草稿、专注记录和个性化设置都会被清空。此操作无法撤销。',
      confirmText: '确认清空',
      cancelText: '保留数据',
      tone: 'danger',
      onConfirm: function () {
        if (ttsPlayer.active) stopListeningPlayback(true);
        cancelSpeech();
        clearFocusInterval();
        state = createDefaultState();
        vocabSession = null;
        wordListUI = { query: '', filter: 'all', limit: 24 };
        closeFocusPanel();
        saveState(true);
        updateFocusUI();
        renderRoute({ scroll: true, animate: true });
        toast('学习数据已清空，重新开始吧。', 'success');
      }
    });
  }

  // =========================================================================
  // 专注计时
  // =========================================================================
  function getFocusRemaining() {
    const focus = state.focus;
    if (focus.running) return Math.max(0, Math.ceil((focus.endsAt - Date.now()) / 1000));
    return Math.max(0, Math.ceil(focus.remaining));
  }

  function clearFocusInterval() {
    if (focusIntervalId) {
      clearInterval(focusIntervalId);
      focusIntervalId = null;
    }
  }

  function startFocusInterval() {
    clearFocusInterval();
    focusIntervalId = setInterval(focusTick, 1000);
  }

  function focusTick() {
    if (!state.focus.running) {
      clearFocusInterval();
      updateFocusUI();
      return;
    }
    if (getFocusRemaining() <= 0) {
      finishFocus(state.focus.endsAt || Date.now());
      return;
    }
    updateFocusUI();
  }

  function ensureAudioContext() {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      if (!audioContext) audioContext = new Ctor();
      if (audioContext.state === 'suspended') audioContext.resume().catch(function () { /* ignore */ });
      return audioContext;
    } catch (error) {
      return null;
    }
  }

  function playChime() {
    const context = ensureAudioContext();
    if (!context) return;
    try {
      const start = context.currentTime + 0.04;
      [523.25, 659.25, 783.99].forEach(function (frequency, index) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start + index * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.075, start + index * 0.16 + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + index * 0.16 + 0.55);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start + index * 0.16);
        oscillator.stop(start + index * 0.16 + 0.6);
      });
    } catch (error) {
      /* Audio is a nice-to-have; never break the timer because of it. */
    }
  }

  function updateFocusUI() {
    if (!state) return;
    const focus = state.focus;
    const remaining = getFocusRemaining();
    const paused = !focus.running && focus.remaining > 0 && focus.remaining < focus.duration;
    focusFabTimeEl.textContent = formatClock(remaining);
    focusFabLabelEl.textContent = focus.running ? '专注中' : (paused ? '已暂停' : '专注计时');
    focusFabEl.classList.toggle('is-running', focus.running);
    focusFabEl.classList.toggle('is-paused', paused);
    focusFabEl.setAttribute('aria-label', focus.running ? '专注计时进行中，剩余 ' + formatClock(remaining) : '打开专注计时');
    focusFabEl.title = focus.running ? '专注中 · 剩余 ' + formatClock(remaining) + '（点击打开计时器）' : '专注计时 · 点击打开';
    focusTimeEl.textContent = formatClock(remaining);
    focusStatusEl.textContent = focus.running ? '保持专注，一次只做一件事。' : (paused ? '已暂停，准备好后继续。' : '准备开始 · 一次只做一件事');
    const elapsed = focus.duration > 0 ? (focus.duration - remaining) / focus.duration : 0;
    focusProgressBarEl.style.width = Math.round(clamp(elapsed, 0, 1) * 100) + '%';
    focusPrimaryEl.textContent = focus.running ? '暂停' : (paused ? '继续专注' : '开始专注');
    focusResetEl.disabled = !focus.running && focus.remaining >= focus.duration;
    $$('[data-focus-preset]').forEach(function (button) {
      const minutes = Number(button.dataset.focusPreset);
      button.classList.toggle('is-active', minutes === focus.preset);
      button.setAttribute('aria-pressed', String(minutes === focus.preset));
      button.disabled = focus.running;
    });
    const sideFocus = document.getElementById('side-focus');
    if (sideFocus) {
      sideFocus.classList.toggle('is-running', focus.running);
      sideFocus.classList.toggle('is-paused', paused);
      const sideFocusLabel = document.getElementById('side-focus-label');
      if (sideFocusLabel) sideFocusLabel.textContent = focus.running ? '专注中' : (paused ? '已暂停' : '专注计时');
      const sideFocusTime = document.getElementById('side-focus-time');
      if (sideFocusTime) sideFocusTime.textContent = formatClock(remaining);
      sideFocus.setAttribute('aria-label', focus.running ? '专注计时进行中，剩余 ' + formatClock(remaining) : '打开专注计时');
    }
    document.title = focus.running ? formatClock(remaining) + ' · 专注中 — ' + BASE_TITLE : BASE_TITLE;
  }

  function openFocusPanel() {
    closeMobileNav();
    focusPanelEl.hidden = false;
    focusPanelOpen = true;
    focusFabEl.setAttribute('aria-expanded', 'true');
    updateFocusUI();
  }

  function closeFocusPanel() {
    if (!focusPanelOpen && focusPanelEl.hidden) return;
    focusPanelOpen = false;
    focusPanelEl.hidden = true;
    focusFabEl.setAttribute('aria-expanded', 'false');
  }

  function toggleFocusPanel() {
    if (focusPanelOpen) closeFocusPanel();
    else openFocusPanel();
  }

  function toggleFocus() {
    const focus = state.focus;
    if (focus.running) {
      focus.remaining = getFocusRemaining();
      focus.running = false;
      focus.endsAt = null;
      focus.startedAt = null;
      clearFocusInterval();
      saveState(true);
      updateFocusUI();
      return;
    }
    if (!focus.remaining || focus.remaining <= 0) focus.remaining = focus.duration;
    focus.running = true;
    focus.startedAt = Date.now();
    focus.endsAt = Date.now() + focus.remaining * 1000;
    ensureAudioContext();
    saveState(true);
    startFocusInterval();
    updateFocusUI();
  }

  function resetFocus() {
    const focus = state.focus;
    focus.running = false;
    focus.endsAt = null;
    focus.startedAt = null;
    focus.remaining = focus.duration;
    clearFocusInterval();
    saveState(true);
    updateFocusUI();
  }

  function setFocusPreset(minutes) {
    if (state.focus.running) return;
    const focus = state.focus;
    focus.preset = minutes;
    focus.duration = minutes * 60;
    focus.remaining = focus.duration;
    focus.endsAt = null;
    focus.startedAt = null;
    clearFocusInterval();
    saveState(true);
    updateFocusUI();
  }

  function finishFocus(endedAt) {
    const focus = state.focus;
    if (!focus.running) return;
    const timestamp = Number.isFinite(Number(endedAt)) ? Number(endedAt) : Date.now();
    const minutes = Math.max(1, Math.round(focus.duration / 60));
    const date = dateKeyFromDate(new Date(timestamp));
    const activity = ensureActivity(date);
    activity.minutes = Math.max(0, Number(activity.minutes) || 0) + minutes;
    state.sessions.push({
      id: 'focus-' + timestamp,
      date: date,
      minutes: minutes,
      preset: focus.preset,
      completedAt: new Date(timestamp).toISOString()
    });
    if (state.sessions.length > 300) state.sessions = state.sessions.slice(-300);
    focus.running = false;
    focus.endsAt = null;
    focus.startedAt = null;
    focus.remaining = focus.duration;
    clearFocusInterval();
    saveState(true);
    updateFocusUI();
    playChime();
    if (currentRoute === 'home' || currentRoute === 'record') renderRoute({ scroll: false });
    toast('专注完成 ' + minutes + ' 分钟，已记入学习记录。', 'success');
  }

  function reconcileFocusTimer() {
    const focus = state.focus;
    if (!focus.running) {
      updateFocusUI();
      return;
    }
    if (!focus.endsAt || focus.endsAt <= Date.now()) {
      finishFocus(focus.endsAt || Date.now());
    } else {
      startFocusInterval();
      updateFocusUI();
    }
  }

  // =========================================================================
  // 浏览器语音合成
  // =========================================================================
  function pickEnglishVoice() {
    if (!('speechSynthesis' in window) || typeof window.speechSynthesis.getVoices !== 'function') return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const english = voices.filter(function (voice) { return /^en([-_]|$)/i.test(voice.lang || ''); });
    if (!english.length) return null;
    function score(voice) {
      let value = 0;
      if (voice.localService) value += 20;
      if (/natural|neural/i.test(voice.name || '')) value += 8;
      if (/aria|jenny|guy|sonia|ryan/i.test(voice.name || '')) value += 6;
      if (/samantha|alex|daniel|karen|moira/i.test(voice.name || '')) value += 5;
      if (/google/i.test(voice.name || '')) value += 3;
      if (/^en-US/i.test(voice.lang || '')) value += 2;
      if (/zira|david/i.test(voice.name || '')) value += 2;
      return value;
    }
    return english.slice().sort(function (a, b) { return score(b) - score(a); })[0];
  }

  function cancelSpeech() {
    ttsPlayer.token += 1;
    ttsPlayer.active = false;
    ttsPlayer.setId = null;
    ttsPlayer.index = 0;
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (error) { /* ignore */ }
  }

  function speakText(text, rate) {
    if (!text) return;
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') {
      toast('当前浏览器不支持语音播放，请使用 Edge 或 Chrome 打开。', 'error');
      return;
    }
    if (ttsPlayer.active) stopListeningPlayback(true);
    try {
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(String(text));
      const voice = pickEnglishVoice();
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang || 'en-US';
      } else {
        utterance.lang = 'en-US';
      }
      utterance.rate = rate || 0.9;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      toast('语音播放失败，请检查浏览器的语音设置。', 'error');
    }
  }

  function syncListeningPlayerUI() {
    const set = LISTENING.find(function (item) { return item.id === state.ui.listeningId; });
    const activeForSet = Boolean(ttsPlayer.active && set && ttsPlayer.setId === set.id && viewEl.dataset.listeningSet === set.id);
    const toggle = document.getElementById('listen-toggle');
    if (toggle) {
      toggle.innerHTML = icon(activeForSet ? 'stop' : 'play') + '<span>' + (activeForSet ? '停止播放' : '播放全文') + '</span>';
      toggle.classList.toggle('is-playing', activeForSet);
    }
    const player = viewEl.querySelector('.listen-player');
    if (player) player.classList.toggle('is-playing', activeForSet);
    const status = document.getElementById('listen-status');
    if (status) {
      status.textContent = activeForSet && set
        ? '正在播放 · 第 ' + (ttsPlayer.index + 1) + ' / ' + set.script.length + ' 句'
        : '点击播放，开始精听';
    }
    $$('[data-listen-rate]').forEach(function (button) {
      button.classList.toggle('is-active', Number(button.dataset.listenRate) === Number(state.ui.listeningRate));
    });
    $$('.transcript-sentence').forEach(function (sentence) {
      sentence.classList.toggle('is-playing', activeForSet && Number(sentence.dataset.sentence) === ttsPlayer.index);
    });
  }

  function finishListeningPlayback() {
    ttsPlayer.active = false;
    ttsPlayer.setId = null;
    ttsPlayer.index = 0;
    ttsPlayer.token += 1;
    syncListeningPlayerUI();
    toast('这一组听完了，去做题吧。', 'info');
  }

  function stopListeningPlayback(quiet) {
    const wasActive = ttsPlayer.active;
    cancelSpeech();
    if (!quiet) syncListeningPlayerUI();
    if (wasActive && !quiet) updateFocusUI();
  }

  function startListeningPlayback(setId, startIndex) {
    const set = LISTENING.find(function (item) { return item.id === setId; });
    if (!set) return;
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') {
      toast('当前浏览器不支持语音播放，请使用 Edge 或 Chrome 打开。', 'error');
      return;
    }
    const token = ttsPlayer.token + 1;
    ttsPlayer.token = token;
    ttsPlayer.active = true;
    ttsPlayer.setId = setId;
    ttsPlayer.index = Math.max(0, Math.min(set.script.length - 1, Number(startIndex) || 0));
    ttsPlayer.rate = TTS_RATES.indexOf(Number(state.ui.listeningRate)) >= 0 ? Number(state.ui.listeningRate) : 1;
    try { window.speechSynthesis.cancel(); } catch (error) { /* ignore */ }
    syncListeningPlayerUI();
    const voice = pickEnglishVoice();

    function speakAt(index) {
      if (token !== ttsPlayer.token || !ttsPlayer.active) return;
      if (index >= set.script.length) {
        finishListeningPlayback();
        return;
      }
      ttsPlayer.index = index;
      syncListeningPlayerUI();
      const utterance = new window.SpeechSynthesisUtterance(set.script[index].text);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang || 'en-US';
      } else {
        utterance.lang = 'en-US';
      }
      utterance.rate = ttsPlayer.rate;
      utterance.pitch = 1;
      utterance.onend = function () {
        if (token !== ttsPlayer.token || !ttsPlayer.active) return;
        if (index + 1 >= set.script.length) finishListeningPlayback();
        else speakAt(index + 1);
      };
      utterance.onerror = function (event) {
        if (token !== ttsPlayer.token || !ttsPlayer.active) return;
        const reason = event && event.error;
        if (reason === 'canceled' || reason === 'interrupted') return;
        cancelSpeech();
        syncListeningPlayerUI();
        toast('语音播放中断，请检查系统的英文语音包后再试。', 'error');
      };
      try {
        window.speechSynthesis.speak(utterance);
      } catch (error) {
        cancelSpeech();
        syncListeningPlayerUI();
        toast('语音播放失败，请检查浏览器的语音设置。', 'error');
      }
    }

    speakAt(ttsPlayer.index);
  }

  function toggleListeningPlayback(setId) {
    if (ttsPlayer.active && ttsPlayer.setId === setId) {
      stopListeningPlayback(false);
      return;
    }
    if (ttsPlayer.active) stopListeningPlayback(true);
    startListeningPlayback(setId, 0);
  }

  function setListeningRate(rate) {
    const nextRate = TTS_RATES.indexOf(Number(rate)) >= 0 ? Number(rate) : 1;
    state.ui.listeningRate = nextRate;
    saveState();
    if (ttsPlayer.active) {
      const currentSet = ttsPlayer.setId;
      const currentIndex = ttsPlayer.index;
      ttsPlayer.rate = nextRate;
      startListeningPlayback(currentSet, currentIndex);
    } else {
      syncListeningPlayerUI();
    }
  }

  // =========================================================================
  // 侧边栏、路由与通用页面元素
  // =========================================================================
  function renderNav() {
    navEl.innerHTML = ROUTES.map(function (route) {
      const active = route.id === currentRoute;
      return '<a class="nav-link' + (active ? ' is-active' : '') + '" href="#/' + route.id + '"' + (active ? ' aria-current="page"' : '') + '>' +
        '<span class="nav-icon">' + icon(route.icon) + '</span>' +
        '<span class="nav-label">' + route.label + '</span>' +
        (active ? '<span class="nav-dot" aria-hidden="true"></span>' : '') +
      '</a>';
    }).join('');
  }

  function renderSidebarBottom() {
    const plan = getPlanState();
    const pct = Math.round((plan.done / plan.total) * 100);
    const streak = getStreakInfo();
    const counts = getVocabCounts();
    const initial = (state.settings.name || '同').trim().charAt(0).toUpperCase();
    const planText = plan.done === plan.total ? '今天的计划已经全部完成。' : '按自己的节奏来，完成一项算一项。';
    const streakText = streak.current > 0 ? '连续学习 ' + streak.current + ' 天' : '从今天开始积累';
    const focus = state.focus;
    const focusRemaining = getFocusRemaining();
    const focusPaused = !focus.running && focus.remaining > 0 && focus.remaining < focus.duration;
    const focusLabel = focus.running ? '专注中' : (focusPaused ? '已暂停' : '专注计时');
    sidebarBottomEl.innerHTML =
      '<button type="button" class="side-focus' + (focus.running ? ' is-running' : '') + (focusPaused ? ' is-paused' : '') + '" id="side-focus" data-open-focus aria-label="打开专注计时">' +
        '<span class="side-focus-icon">' + icon('clock') + '</span>' +
        '<span class="side-focus-copy"><span id="side-focus-label">' + focusLabel + '</span><strong id="side-focus-time">' + formatClock(focusRemaining) + '</strong></span>' +
        '<span class="side-focus-arrow">' + icon('chevron-right') + '</span>' +
      '</button>' +
      '<div class="side-plan">' +
        '<div class="side-plan-head"><span>今日计划</span><strong>' + plan.done + ' / ' + plan.total + '</strong></div>' +
        '<div class="progress progress--light"><span style="width:' + pct + '%"></span></div>' +
        '<p>' + planText + '</p>' +
      '</div>' +
      '<button type="button" class="profile-btn" data-open-settings aria-label="打开学习设置">' +
        '<span class="avatar" aria-hidden="true">' + escapeHtml(initial) + '</span>' +
        '<span class="profile-copy"><strong>' + escapeHtml(state.settings.name) + '</strong><small>' + escapeHtml(streakText) + '</small></span>' +
        '<span class="profile-gear">' + icon('sliders') + '</span>' +
      '</button>' +
      '<p class="sidebar-footnote">' + icon('lock') + ' 数据保存在本机浏览器</p>';
  }

  function pageHead(options) {
    const opts = options || {};
    return '<header class="page-head reveal">' +
      '<div class="page-head-copy">' +
        '<p class="eyebrow">' + escapeHtml(opts.eyebrow || '') + '</p>' +
        '<h1 class="page-title">' + escapeHtml(opts.title || '') + '</h1>' +
        (opts.description ? '<p class="page-desc">' + opts.description + '</p>' : '') +
      '</div>' +
      (opts.aside ? '<div class="page-head-aside">' + opts.aside + '</div>' : '') +
    '</header>';
  }

  function pageFooterHtml() {
    return '<footer class="page-footer"><span>CET-6 学习工作台</span><span>第一版 · 本机离线使用 · 数据只保存在当前浏览器</span></footer>';
  }

  function getRawRoute() {
    return String(window.location.hash || '').replace(/^#\/?/, '').split(/[\/?]/)[0];
  }

  function getRouteFromHash() {
    const raw = getRawRoute();
    return ROUTE_MAP.has(raw) ? raw : 'home';
  }

  function go(route) {
    const target = ROUTE_MAP.has(route) ? route : 'home';
    if (getRouteFromHash() === target) {
      closeMobileNav();
      return;
    }
    window.location.hash = '#/' + target;
  }

  function handleRouteChange() {
    const next = getRouteFromHash();
    if (next === currentRoute) {
      closeMobileNav();
      return;
    }
    if (currentRoute === 'listening') stopListeningPlayback(true);
    cancelSpeech();
    if (modalOpen) closeModal();
    closeFocusPanel();
    closeMobileNav();
    saveState(true);
    currentRoute = next;
    renderRoute({ scroll: true, animate: true });
  }

  function renderRoute(options) {
    const opts = options || {};
    const shouldScroll = opts.scroll !== false;
    const animate = Boolean(opts.animate);
    const y = window.scrollY;
    viewEl.classList.remove('is-entering');
    viewEl.dataset.listeningSet = '';
    renderNav();
    renderSidebarBottom();
    const mount = VIEWS[currentRoute] || VIEWS.home;
    mount();
    viewEl.insertAdjacentHTML('beforeend', pageFooterHtml());
    if (animate) {
      requestAnimationFrame(function () {
        viewEl.classList.add('is-entering');
        if (enterTimer) clearTimeout(enterTimer);
        enterTimer = setTimeout(function () {
          viewEl.classList.remove('is-entering');
          enterTimer = null;
        }, 1000);
      });
    }
    window.scrollTo(0, shouldScroll ? 0 : y);
    syncListeningPlayerUI();
    updateFocusUI();
  }

  function openMobileNav() {
    document.body.classList.add('nav-open');
    drawerBackdropEl.classList.add('is-open');
    menuToggleEl.setAttribute('aria-expanded', 'true');
    closeFocusPanel();
  }

  function closeMobileNav() {
    document.body.classList.remove('nav-open');
    drawerBackdropEl.classList.remove('is-open');
    menuToggleEl.setAttribute('aria-expanded', 'false');
  }

  // =========================================================================
  // 热力图、专注柱状图与首页
  // =========================================================================
  function getDayScore(activity) {
    const exercises = activity.listening + activity.reading + activity.writing + activity.translation;
    return activity.words + exercises * 3 + activity.minutes / 5;
  }

  function getHeatLevel(score) {
    if (score <= 0) return 0;
    if (score < 10) return 1;
    if (score < 25) return 2;
    if (score < 50) return 3;
    return 4;
  }

  function renderHeatmap(weeks) {
    const today = todayKey();
    const monday = startOfWeekKey(today);
    const start = addDays(monday, -(weeks - 1) * 7);
    let cells = '';
    let week = 0;
    for (week = 0; week < weeks; week += 1) {
      for (let day = 0; day < 7; day += 1) {
        const key = addDays(start, week * 7 + day);
        if (key > today) {
          cells += '<span class="heat-cell is-future" aria-hidden="true"></span>';
          continue;
        }
        const activity = getActivity(key);
        const score = getDayScore(activity);
        const level = getHeatLevel(score);
        const exerciseCount = activity.listening + activity.reading + activity.writing + activity.translation;
        const summary = score > 0
          ? activity.words + ' 词 · ' + exerciseCount + ' 次练习 · ' + activity.minutes + ' 分钟专注'
          : '没有学习记录';
        const label = formatDateLong(key) + '：' + summary;
        cells += '<span class="heat-cell level-' + level + '" title="' + escapeHtml(label) + '" aria-label="' + escapeHtml(label) + '"></span>';
      }
    }
    return '<div class="heatmap-wrap">' +
      '<div class="heatmap-days" aria-hidden="true"><span>一</span><span></span><span>三</span><span></span><span>五</span><span></span><span>日</span></div>' +
      '<div class="heatmap-grid" role="img" aria-label="最近 ' + weeks + ' 周的学习足迹">' + cells + '</div>' +
    '</div>';
  }

  function renderHeatmapLegend() {
    const blocks = [0, 1, 2, 3, 4].map(function (level) {
      return '<span class="heat-cell level-' + level + '" aria-hidden="true"></span>';
    }).join('');
    return '<div class="heatmap-legend"><span>少</span>' + blocks + '<span>多</span></div>';
  }

  function renderFocusChart(data) {
    if (!data.total) {
      return '<div class="chart-empty">' +
        '<span class="chart-empty-icon">' + icon('clock') + '</span>' +
        '<p>还没有专注记录。开始一次 25 分钟的专注，让今天留下一点痕迹。</p>' +
        '<button type="button" class="btn btn-outline btn-sm" data-open-focus>开始专注</button>' +
      '</div>';
    }
    const bars = data.days.map(function (day) {
      const height = day.minutes > 0 ? Math.max(6, Math.round((day.minutes / data.max) * 100)) : 0;
      return '<div class="bar-col' + (day.isToday ? ' is-today' : '') + '" title="' + escapeHtml(formatDateLong(day.key)) + ' · ' + day.minutes + ' 分钟">' +
        '<span class="bar-value">' + (day.minutes > 0 ? day.minutes : '') + '</span>' +
        '<div class="bar-track"><span class="bar" style="height:' + height + '%"></span></div>' +
        '<span class="bar-label">' + day.label + '</span>' +
      '</div>';
    }).join('');
    return '<div class="bar-chart" role="img" aria-label="近 7 天专注时长共 ' + data.total + ' 分钟">' + bars + '</div>';
  }

  function renderHome() {
    const today = todayKey();
    const plan = getPlanState();
    const planPct = Math.round((plan.done / plan.total) * 100);
    const daysLeft = daysBetween(today, state.settings.examDate);
    const counts = getVocabCounts();
    const streak = getStreakInfo();
    const focusData = getFocusWeekData();
    const totalMinutes = sumTotalMinutes();
    const weekExercises = getWeekExercises();
    const wordOfDay = WORDS.length ? WORDS[Math.floor(dateUTC(today) / 86400000) % WORDS.length] : null;
    const dashOffset = RING_CIRCUMFERENCE * (1 - plan.done / plan.total);

    let countdownHtml = '';
    if (daysLeft > 0) countdownHtml = '<strong>' + pad2(daysLeft) + '</strong><span>天</span>';
    else if (daysLeft === 0) countdownHtml = '<strong class="is-today">今天</strong>';
    else countdownHtml = '<strong class="is-past">已过</strong>';

    const goalText = daysLeft < 0
      ? '<button type="button" class="link-button link-button--light" data-open-settings>更新目标日</button>'
      : '目标日 ' + formatDateDot(state.settings.examDate);

    const planRows = plan.items.map(function (item) {
      return '<a class="plan-row' + (item.done ? ' is-done' : '') + '" href="#/' + item.route + '">' +
        '<span class="plan-icon">' + icon(item.icon) + '</span>' +
        '<span class="plan-copy"><strong>' + item.title + '</strong><small>' + item.desc + '</small></span>' +
        '<span class="plan-check">' + (item.done ? icon('check') : icon('chevron-right')) + '</span>' +
      '</a>';
    }).join('');

    const statCards =
      '<a class="stat-card reveal" style="--i:2" href="#/record">' +
        '<span class="stat-top"><span class="stat-icon stat-icon--flame">' + icon('flame') + '</span>' + icon('arrow-up-right') + '</span>' +
        '<span class="stat-label">连续学习</span>' +
        '<span class="stat-value">' + streak.current + '<small>天</small></span>' +
        '<span class="stat-note">最长连续 ' + streak.best + ' 天</span>' +
      '</a>' +
      '<a class="stat-card reveal" style="--i:3" href="#/vocab">' +
        '<span class="stat-top"><span class="stat-icon stat-icon--sage">' + icon('book') + '</span>' + icon('arrow-up-right') + '</span>' +
        '<span class="stat-label">已学词汇</span>' +
        '<span class="stat-value">' + counts.studied + '<small>/ ' + counts.total + ' 词</small></span>' +
        '<span class="stat-note">' + counts.masteredTotal + ' 词已掌握</span>' +
      '</a>' +
      '<a class="stat-card reveal" style="--i:4" href="#/record">' +
        '<span class="stat-top"><span class="stat-icon stat-icon--gold">' + icon('clock') + '</span>' + icon('arrow-up-right') + '</span>' +
        '<span class="stat-label">专注时长</span>' +
        '<span class="stat-value">' + totalMinutes + '<small>分钟</small></span>' +
        '<span class="stat-note">' + state.sessions.length + ' 次专注</span>' +
      '</a>' +
      '<a class="stat-card reveal" style="--i:5" href="#/record">' +
        '<span class="stat-top"><span class="stat-icon stat-icon--ink">' + icon('sparkles') + '</span>' + icon('arrow-up-right') + '</span>' +
        '<span class="stat-label">本周练习</span>' +
        '<span class="stat-value">' + weekExercises + '<small>次</small></span>' +
        '<span class="stat-note">听力 · 阅读 · 写作 · 翻译</span>' +
      '</a>';

    const wordOfDayHtml = wordOfDay
      ? '<div class="word-card-top">' +
          '<div><p class="eyebrow">WORD OF THE DAY</p><h2>每日一词</h2></div>' +
          '<button type="button" class="icon-btn sound-btn" data-speak-word="' + escapeHtml(wordOfDay.word) + '" aria-label="播放 ' + escapeHtml(wordOfDay.word) + ' 的发音">' + icon('volume') + '</button>' +
        '</div>' +
        '<div class="wotd-word"><h3>' + escapeHtml(wordOfDay.word) + '</h3><span class="phonetic">' + escapeHtml(wordOfDay.phonetic) + '</span></div>' +
        '<p class="wotd-meaning"><span class="pos">' + escapeHtml(wordOfDay.pos) + '</span>' + escapeHtml(wordOfDay.meaning) + '</p>' +
        '<blockquote class="wotd-example"><p>' + escapeHtml(wordOfDay.example) + '</p><footer>' + escapeHtml(wordOfDay.exampleZh) + '</footer></blockquote>' +
        '<div class="chips">' + (wordOfDay.collocations || []).map(function (item) { return '<span class="chip chip--soft">' + escapeHtml(item) + '</span>'; }).join('') + '</div>' +
        '<div class="word-card-foot"><span class="tag tag--' + tagClass(wordOfDay.tag) + '">' + escapeHtml(wordOfDay.tag) + '</span><a class="text-link" href="#/vocab">去词汇里学习' + icon('arrow-right') + '</a></div>'
      : '<p class="muted">词库数据未加载。</p>';

    viewEl.innerHTML =
      '<div class="home-topline reveal" style="--i:0">' +
        '<span class="home-crumb">' + icon('home') + ' 今日总览</span>' +
        '<span class="home-date">' + formatDateLong(today) + '</span>' +
      '</div>' +
      '<section class="hero reveal" style="--i:1">' +
        '<div class="hero-copy">' +
          '<p class="eyebrow eyebrow--light">CET-6 · DAILY WORKBENCH</p>' +
          '<h1>把今天的英语，<br><em>学扎实。</em></h1>' +
          '<p class="hero-desc">' + getGreeting() + '，' + escapeHtml(state.settings.name) + '。今天也从一小组单词开始，把进步留在日常里。</p>' +
          '<div class="hero-actions">' +
            '<a class="btn btn-accent" href="#/vocab">' + icon('book') + (counts.studied > 0 ? '继续背词' : '开始背词') + '</a>' +
            '<a class="btn btn-ghost-light" href="#/listening">' + icon('headphones') + '练一组听力</a>' +
          '</div>' +
        '</div>' +
        '<div class="hero-aside">' +
          '<span class="hero-watermark" aria-hidden="true">06</span>' +
          '<div class="countdown-wrap">' +
            '<p class="countdown-label">距目标考试日</p>' +
            '<div class="countdown-ring">' +
              '<svg viewBox="0 0 160 160" role="img" aria-label="今日计划完成 ' + plan.done + ' / ' + plan.total + ' 项">' +
                '<circle class="ring-track" cx="80" cy="80" r="' + RING_RADIUS + '"></circle>' +
                '<circle class="ring-progress" cx="80" cy="80" r="' + RING_RADIUS + '" style="stroke-dasharray:' + RING_CIRCUMFERENCE.toFixed(2) + ';stroke-dashoffset:' + dashOffset.toFixed(2) + '"></circle>' +
              '</svg>' +
              '<div class="countdown-center">' + countdownHtml + '</div>' +
            '</div>' +
            '<div class="countdown-foot"><span>' + goalText + '</span><span>今日计划 ' + plan.done + ' / ' + plan.total + '</span></div>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<section class="stat-grid" aria-label="学习概览">' + statCards + '</section>' +
      '<div class="home-grid home-grid--main">' +
        '<section class="card plan-card reveal" style="--i:6">' +
          '<div class="card-head">' +
            '<div><p class="eyebrow">TODAY\'S PLAN</p><h2>今日计划</h2></div>' +
            '<span class="plan-counter">' + plan.done + ' / ' + plan.total + ' 完成</span>' +
          '</div>' +
          '<div class="progress plan-progress"><span style="width:' + planPct + '%"></span></div>' +
          '<div class="plan-list">' + planRows + '</div>' +
        '</section>' +
        '<section class="card word-card reveal" style="--i:7">' + wordOfDayHtml + '</section>' +
      '</div>' +
      '<div class="home-grid home-grid--secondary">' +
        '<section class="card chart-card reveal" style="--i:8">' +
          '<div class="card-head">' +
            '<div><p class="eyebrow">FOCUS THIS WEEK</p><h2>近 7 天专注</h2></div>' +
            '<span class="chart-total">' + focusData.total + ' <small>分钟</small></span>' +
          '</div>' +
          renderFocusChart(focusData) +
        '</section>' +
        '<section class="card heat-card reveal" style="--i:9">' +
          '<div class="card-head">' +
            '<div><p class="eyebrow">LEARNING FOOTPRINT</p><h2>学习足迹</h2></div>' +
            '<span class="card-meta">最近 14 周</span>' +
          '</div>' +
          renderHeatmap(14) +
          '<div class="heat-foot"><span>每一个小格，都是你坐下来的那段时间。</span>' + renderHeatmapLegend() + '</div>' +
        '</section>' +
      '</div>';
  }

  // =========================================================================
  // 词汇：队列、闪卡与词表
  // =========================================================================
  function buildDailyQueue() {
    const today = todayKey();
    const log = readLog(today);
    const learnedToday = new Set(log.words);
    const due = [];
    const fresh = [];
    WORDS.forEach(function (word) {
      if (learnedToday.has(word.id)) return;
      const record = getWordRec(word.id);
      const status = record && STATUS_INFO[record.status] ? record.status : 'new';
      if (status === 'new') fresh.push(word.id);
      else if (record && record.due && record.due <= today) due.push(word.id);
    });
    due.sort(function (a, b) {
      const recordA = getWordRec(a) || {};
      const recordB = getWordRec(b) || {};
      return String(recordA.due || '').localeCompare(String(recordB.due || '')) || (Number(recordA.streak) || 0) - (Number(recordB.streak) || 0);
    });
    const remaining = Math.max(0, state.settings.dailyWords - learnedToday.size);
    return due.concat(fresh.slice(0, remaining));
  }

  function buildExtraQueue() {
    const today = todayKey();
    const learnedToday = new Set(readLog(today).words);
    const statusRank = { learning: 0, new: 1, known: 2, mastered: 3 };
    const sorted = WORDS.slice().sort(function (a, b) {
      const recordA = getWordRec(a.id) || {};
      const recordB = getWordRec(b.id) || {};
      const studiedA = learnedToday.has(a.id) ? 0 : 1;
      const studiedB = learnedToday.has(b.id) ? 0 : 1;
      if (studiedA !== studiedB) return studiedA - studiedB;
      const statusA = statusRank[recordA.status] != null ? statusRank[recordA.status] : 1;
      const statusB = statusRank[recordB.status] != null ? statusRank[recordB.status] : 1;
      if (statusA !== statusB) return statusA - statusB;
      return (Number(recordA.streak) || 0) - (Number(recordB.streak) || 0) || a.id.localeCompare(b.id);
    });
    const size = Math.min(sorted.length, Math.max(10, Math.min(20, state.settings.dailyWords)));
    return sorted.slice(0, size).map(function (word) { return word.id; });
  }

  function createVocabSession(queue) {
    const items = Array.isArray(queue) ? queue.slice() : [];
    return {
      date: todayKey(),
      queue: items,
      index: 0,
      done: items.length === 0,
      revealed: false,
      stats: { again: 0, hard: 0, good: 0 }
    };
  }

  function ensureVocabSession() {
    const today = todayKey();
    if (!vocabSession || vocabSession.date !== today) {
      vocabSession = createVocabSession(buildDailyQueue());
    }
    if (vocabSession.index >= vocabSession.queue.length) vocabSession.done = true;
    return vocabSession;
  }

  function startExtraGroup() {
    const queue = buildExtraQueue();
    vocabSession = createVocabSession(queue);
    renderRoute({ scroll: false });
  }

  function revealCurrentCard() {
    if (!vocabSession || vocabSession.done || vocabSession.revealed) return;
    const answer = document.getElementById('flashcard-answer');
    if (!answer) return;
    vocabSession.revealed = true;
    answer.hidden = false;
    const actions = document.getElementById('flashcard-actions');
    const hint = document.getElementById('flashcard-hint');
    const card = document.getElementById('flashcard');
    if (actions) actions.hidden = false;
    if (hint) hint.hidden = true;
    if (card) card.classList.add('is-revealed');
  }

  function rateCurrentWord(rating) {
    if (!vocabSession || vocabSession.done || !vocabSession.revealed) return;
    if (['again', 'hard', 'good'].indexOf(rating) < 0) return;
    const wordId = vocabSession.queue[vocabSession.index];
    if (!wordId) return;
    const today = todayKey();
    const record = ensureVocabRec(wordId);
    if (rating === 'again') {
      record.status = 'learning';
      record.streak = 0;
      record.due = today;
    } else if (rating === 'hard') {
      record.streak = Math.max(0, record.streak - 1);
      record.status = statusFromStreak(record.streak);
      record.due = addDays(today, 1);
    } else {
      record.streak += 1;
      record.status = statusFromStreak(record.streak);
      const interval = record.streak <= 1 ? 1 : record.streak === 2 ? 3 : record.streak === 3 ? 7 : 14;
      record.due = addDays(today, interval);
    }
    record.reps += 1;
    record.lastSeen = today;
    record.lastRating = rating;
    markDaily('words', wordId);
    vocabSession.stats[rating] += 1;
    vocabSession.index += 1;
    if (rating === 'again') vocabSession.queue.push(wordId);
    vocabSession.revealed = false;
    if (vocabSession.index >= vocabSession.queue.length) vocabSession.done = true;
    saveState();
    renderRoute({ scroll: false });
  }

  function toggleFavorite(wordId) {
    const word = WORD_MAP.get(wordId);
    if (!word) return;
    const record = ensureVocabRec(wordId);
    record.favorite = !record.favorite;
    saveState();
    $$('[data-favorite]').forEach(function (button) {
      if (button.dataset.favorite !== wordId) return;
      button.classList.toggle('is-on', record.favorite);
      button.setAttribute('aria-pressed', String(record.favorite));
      button.setAttribute('aria-label', (record.favorite ? '取消收藏 ' : '收藏 ') + word.word);
    });
    if (currentRoute === 'vocab' && state.ui.vocabMode === 'list' && wordListUI.filter === 'favorite' && !record.favorite) {
      renderWordRows();
    }
  }

  function getFilteredWords() {
    const query = wordListUI.query.trim().toLowerCase();
    return WORDS.filter(function (word) {
      const record = getWordRec(word.id);
      const status = record && STATUS_INFO[record.status] ? record.status : 'new';
      const favorite = Boolean(record && record.favorite);
      if (wordListUI.filter === 'favorite' && !favorite) return false;
      if (wordListUI.filter === 'new' && status !== 'new') return false;
      if (wordListUI.filter === 'learning' && status !== 'learning') return false;
      if (wordListUI.filter === 'mastered' && status !== 'known' && status !== 'mastered') return false;
      if (query) {
        const haystack = [word.word, word.phonetic, word.pos, word.meaning, word.tag, word.example, word.exampleZh]
          .concat(word.collocations || []).join(' ').toLowerCase();
        if (haystack.indexOf(query) < 0) return false;
      }
      return true;
    });
  }

  function wordRowHtml(word) {
    const record = getWordRec(word.id);
    const status = record && STATUS_INFO[record.status] ? record.status : 'new';
    const favorite = Boolean(record && record.favorite);
    return '<article class="word-row">' +
      '<div class="word-row-main">' +
        '<div class="word-row-title"><h3>' + escapeHtml(word.word) + '</h3><span class="phonetic">' + escapeHtml(word.phonetic) + '</span></div>' +
        '<p class="word-row-meaning"><span class="pos">' + escapeHtml(word.pos) + '</span>' + escapeHtml(word.meaning) + '</p>' +
      '</div>' +
      '<div class="word-row-meta">' +
        '<span class="tag tag--' + tagClass(word.tag) + '">' + escapeHtml(word.tag) + '</span>' +
        statusChip(status) +
        '<button type="button" class="icon-btn" data-speak-word="' + escapeHtml(word.word) + '" aria-label="播放 ' + escapeHtml(word.word) + ' 的发音">' + icon('volume') + '</button>' +
        '<button type="button" class="icon-btn star-btn' + (favorite ? ' is-on' : '') + '" data-favorite="' + escapeHtml(word.id) + '" aria-pressed="' + favorite + '" aria-label="' + (favorite ? '取消收藏 ' : '收藏 ') + escapeHtml(word.word) + '">' + icon('star') + '</button>' +
      '</div>' +
    '</article>';
  }

  function renderWordRows() {
    const list = document.getElementById('word-list');
    if (!list) return;
    const filtered = getFilteredWords();
    const visible = filtered.slice(0, wordListUI.limit);
    const count = document.getElementById('word-count');
    if (count) {
      count.textContent = filtered.length
        ? '共 ' + filtered.length + ' 个词 · 当前显示 ' + visible.length + ' 个'
        : '没有找到符合条件的单词';
    }
    if (!visible.length) {
      list.innerHTML = '<div class="empty-state empty-state--compact">' +
        '<span class="empty-icon">' + icon('search') + '</span>' +
        '<h3>没有找到单词</h3>' +
        '<p>换一个关键词，或者清除筛选条件再试试。</p>' +
        '<button type="button" class="btn btn-outline btn-sm" data-word-clear>清除筛选</button>' +
      '</div>';
    } else {
      list.innerHTML = visible.map(wordRowHtml).join('');
    }
    const more = document.getElementById('word-list-more');
    if (more) {
      if (visible.length < filtered.length) {
        more.innerHTML = '<button type="button" class="btn btn-outline" id="word-load-more">显示更多</button>';
        const button = document.getElementById('word-load-more');
        if (button) {
          button.addEventListener('click', function () {
            wordListUI.limit += 24;
            renderWordRows();
          });
        }
      } else {
        more.innerHTML = '';
      }
    }
  }

  function renderVocab() {
    const mode = state.ui.vocabMode === 'list' ? 'list' : 'cards';
    const counts = getVocabCounts();
    const daily = state.settings.dailyWords;
    const wordsToday = getActivity(todayKey()).words;

    let body = '';
    if (mode === 'cards') {
      const session = ensureVocabSession();
      const word = !session.done && session.queue[session.index] ? WORD_MAP.get(session.queue[session.index]) : null;
      if (!word) {
        const emptyQueue = session.queue.length === 0;
        let title = emptyQueue ? (wordsToday >= daily ? '今天的词汇目标完成了' : '暂时没有到期的复习') : '这一组学完了';
        let copy = emptyQueue
          ? (wordsToday >= daily ? '已经完成今天的词量，记忆会在明天继续巩固。想多学一点，可以再来一组。' : '词库里暂时没有到期的复习内容，可以自由复习或调整每日目标。')
          : '本轮共作答 ' + session.index + ' 次。记忆需要间隔，明天再回来看看这些词。';
        body =
          '<section class="card study-done reveal" style="--i:2">' +
            '<span class="done-mark">' + icon('check') + '</span>' +
            '<p class="eyebrow">SESSION COMPLETE</p>' +
            '<h2>' + title + '</h2>' +
            '<p class="study-done-copy">' + copy + '</p>' +
            '<div class="done-stats">' +
              '<div><strong>' + wordsToday + '</strong><span>今日词数</span></div>' +
              '<div><strong>' + session.stats.good + '</strong><span>本轮认识</span></div>' +
              '<div><strong>' + session.stats.hard + '</strong><span>本轮模糊</span></div>' +
              '<div><strong>' + session.stats.again + '</strong><span>本轮忘记</span></div>' +
            '</div>' +
            '<div class="done-actions">' +
              '<button type="button" class="btn btn-primary" data-extra-group>' + icon('plus') + '再学一组</button>' +
              '<button type="button" class="btn btn-outline" data-vocab-mode="list">' + icon('list') + '去词表复习</button>' +
              '<a class="btn btn-ghost" href="#/home">返回今日总览</a>' +
            '</div>' +
          '</section>';
      } else {
        const status = getWordRec(word.id) && STATUS_INFO[getWordRec(word.id).status] ? getWordRec(word.id).status : 'new';
        const record = getWordRec(word.id) || {};
        const favorite = Boolean(record.favorite);
        const total = session.queue.length;
        const pct = total ? Math.round((session.index / total) * 100) : 0;
        const current = Math.min(session.index + 1, total);
        body =
          '<div class="study-progress-row reveal" style="--i:2">' +
            '<div class="study-progress-copy"><span>本组进度</span><strong>' + current + '<small> / ' + total + '</small></strong></div>' +
            '<div class="progress study-progress"><span style="width:' + pct + '%"></span></div>' +
            '<div class="study-progress-meta">今日已学 <b>' + wordsToday + '</b> / ' + daily + ' 词</div>' +
          '</div>' +
          '<div class="study-grid">' +
            '<div class="flashcard-column">' +
              '<div class="flashcard' + (session.revealed ? ' is-revealed' : '') + ' reveal" id="flashcard" style="--i:3" tabindex="0" role="group" aria-label="单词卡：' + escapeHtml(word.word) + '，按空格显示释义">' +
                '<div class="flashcard-top">' +
                  '<div class="flashcard-tags"><span class="tag tag--' + tagClass(word.tag) + '">' + escapeHtml(word.tag) + '</span>' + statusChip(status) + '</div>' +
                  '<button type="button" class="icon-btn star-btn' + (favorite ? ' is-on' : '') + '" data-favorite="' + escapeHtml(word.id) + '" aria-pressed="' + favorite + '" aria-label="' + (favorite ? '取消收藏 ' : '收藏 ') + escapeHtml(word.word) + '">' + icon('star') + '</button>' +
                '</div>' +
                '<div class="flashcard-front">' +
                  '<div class="flashcard-word-line"><h2>' + escapeHtml(word.word) + '</h2><button type="button" class="icon-btn sound-btn" data-speak-word="' + escapeHtml(word.word) + '" aria-label="播放 ' + escapeHtml(word.word) + ' 的发音">' + icon('volume') + '</button></div>' +
                  '<p class="flashcard-phonetic">' + escapeHtml(word.phonetic) + '</p>' +
                  '<div class="flashcard-hint" id="flashcard-hint"' + (session.revealed ? ' hidden' : '') + '>' +
                    '<p>先在心里回忆它的意思</p>' +
                    '<button type="button" class="reveal-btn" data-reveal-card>显示释义' + icon('chevron-down') + '</button>' +
                  '</div>' +
                '</div>' +
                '<div class="flashcard-answer" id="flashcard-answer"' + (session.revealed ? '' : ' hidden') + '>' +
                  '<div class="answer-meaning"><span class="pos">' + escapeHtml(word.pos) + '</span><strong>' + escapeHtml(word.meaning) + '</strong></div>' +
                  '<div class="answer-example"><p class="example-en">' + escapeHtml(word.example) + '</p><p class="example-zh">' + escapeHtml(word.exampleZh) + '</p></div>' +
                  '<div class="answer-colloc"><span class="answer-label">常用搭配</span><div class="chips">' + (word.collocations || []).map(function (item) { return '<span class="chip chip--soft">' + escapeHtml(item) + '</span>'; }).join('') + '</div></div>' +
                '</div>' +
              '</div>' +
              '<div class="rate-actions" id="flashcard-actions"' + (session.revealed ? '' : ' hidden') + '>' +
                '<button type="button" class="rate-btn rate-btn--again" data-rate="again"><span class="rate-key">1</span><span class="rate-copy"><strong>忘记</strong><small>本组稍后再出现</small></span></button>' +
                '<button type="button" class="rate-btn rate-btn--hard" data-rate="hard"><span class="rate-key">2</span><span class="rate-copy"><strong>模糊</strong><small>明天再复习</small></span></button>' +
                '<button type="button" class="rate-btn rate-btn--good" data-rate="good"><span class="rate-key">3</span><span class="rate-copy"><strong>认识</strong><small>按间隔复习</small></span></button>' +
              '</div>' +
              '<p class="key-hint"><kbd>Space</kbd> 显示释义<span class="dot-sep">·</span><kbd>1</kbd> 忘记<span class="dot-sep">·</span><kbd>2</kbd> 模糊<span class="dot-sep">·</span><kbd>3</kbd> 认识</p>' +
            '</div>' +
            '<aside class="study-aside">' +
              '<div class="card aside-card reveal" style="--i:4">' +
                '<p class="eyebrow">THIS ROUND</p><h3>本组概况</h3>' +
                '<div class="aside-stats">' +
                  '<div><span>认识</span><strong>' + session.stats.good + '</strong></div>' +
                  '<div><span>模糊</span><strong>' + session.stats.hard + '</strong></div>' +
                  '<div><span>忘记</span><strong>' + session.stats.again + '</strong></div>' +
                '</div>' +
                '<p class="aside-note">' + icon('sparkles') + '<span>连续认识 2 次进入“已掌握”，3 次进入“熟练”。</span></p>' +
              '</div>' +
              '<div class="card aside-card reveal" style="--i:5">' +
                '<p class="eyebrow">HOW IT WORKS</p><h3>间隔复习</h3>' +
                '<ul class="mini-list">' +
                  '<li><b>忘记</b>：本组稍后再见一次</li>' +
                  '<li><b>模糊</b>：明天复习</li>' +
                  '<li><b>认识</b>：隔 1、3、7、14 天再见</li>' +
                '</ul>' +
              '</div>' +
            '</aside>' +
          '</div>';
      }
    } else {
      const filters = WORD_FILTERS.map(function (filter) {
        const active = wordListUI.filter === filter.id;
        return '<button type="button" class="filter-chip' + (active ? ' is-active' : '') + '" data-word-filter="' + filter.id + '" aria-pressed="' + active + '">' + filter.label + '</button>';
      }).join('');
      body =
        '<section class="card word-list-card reveal" style="--i:2">' +
          '<div class="word-list-toolbar">' +
            '<label class="search-box" for="word-search">' + icon('search') +
              '<input id="word-search" type="search" placeholder="搜索单词、释义或搭配" value="' + escapeHtml(wordListUI.query) + '" autocomplete="off" spellcheck="false">' +
            '</label>' +
            '<div class="word-filters" role="group" aria-label="筛选单词">' + filters + '</div>' +
          '</div>' +
          '<div class="word-list-meta"><span id="word-count">' + escapeHtml('共 ' + counts.total + ' 个词') + '</span><span class="word-list-tip">星标收藏 · 喇叭发音</span></div>' +
          '<div class="word-list" id="word-list"></div>' +
          '<div class="word-list-more" id="word-list-more"></div>' +
        '</section>';
    }

    const toolbar =
      '<div class="module-toolbar reveal" style="--i:1">' +
        '<div class="segmented" role="group" aria-label="词汇学习方式">' +
          '<button type="button" class="seg-btn' + (mode === 'cards' ? ' is-active' : '') + '" data-vocab-mode="cards" aria-pressed="' + (mode === 'cards') + '">' + icon('cards') + '闪卡学习</button>' +
          '<button type="button" class="seg-btn' + (mode === 'list' ? ' is-active' : '') + '" data-vocab-mode="list" aria-pressed="' + (mode === 'list') + '">' + icon('list') + '词表浏览</button>' +
        '</div>' +
        '<div class="toolbar-meta">词库 <strong>' + counts.total + '</strong> 词<span class="dot-sep">·</span>已掌握 <strong>' + counts.masteredTotal + '</strong></div>' +
      '</div>';

    viewEl.innerHTML =
      pageHead({
        eyebrow: 'VOCABULARY',
        title: '词汇',
        description: '按熟悉程度安排复习节奏。先诚实判断，再让每个词在合适的时间回来。',
        aside: '<span class="meta-pill">' + icon('book') + '今日 ' + wordsToday + ' / ' + daily + ' 词</span><span class="meta-pill">' + icon('check') + '已掌握 ' + counts.masteredTotal + '</span>'
      }) +
      toolbar +
      body;

    $$('[data-vocab-mode]', viewEl).forEach(function (button) {
      button.addEventListener('click', function () {
        state.ui.vocabMode = button.dataset.vocabMode === 'list' ? 'list' : 'cards';
        saveState();
        renderRoute({ scroll: false });
      });
    });

    const extraButton = viewEl.querySelector('[data-extra-group]');
    if (extraButton) extraButton.addEventListener('click', startExtraGroup);

    if (mode === 'cards') {
      const card = document.getElementById('flashcard');
      if (card) {
        card.addEventListener('click', function (event) {
          if (event.target.closest('[data-speak-word], [data-favorite], [data-reveal-card]')) return;
          revealCurrentCard();
        });
      }
      $$('[data-rate]', viewEl).forEach(function (button) {
        button.addEventListener('click', function () { rateCurrentWord(button.dataset.rate); });
      });
    } else {
      const searchInput = document.getElementById('word-search');
      if (searchInput) {
        searchInput.addEventListener('input', function () {
          wordListUI.query = searchInput.value;
          wordListUI.limit = 24;
          renderWordRows();
        });
      }
      const filterWrap = viewEl.querySelector('.word-filters');
      if (filterWrap) {
        filterWrap.addEventListener('click', function (event) {
          const button = event.target.closest('[data-word-filter]');
          if (!button) return;
          wordListUI.filter = button.dataset.wordFilter;
          wordListUI.limit = 24;
          $$('[data-word-filter]', filterWrap).forEach(function (item) {
            const active = item.dataset.wordFilter === wordListUI.filter;
            item.classList.toggle('is-active', active);
            item.setAttribute('aria-pressed', String(active));
          });
          renderWordRows();
        });
      }
      const wordList = document.getElementById('word-list');
      if (wordList) {
        wordList.addEventListener('click', function (event) {
          if (!event.target.closest('[data-word-clear]')) return;
          wordListUI = { query: '', filter: 'all', limit: 24 };
          renderRoute({ scroll: false });
        });
      }
      renderWordRows();
    }
  }

  // =========================================================================
  // 题目组件（听力 / 阅读共用）
  // =========================================================================
  function getListeningRecord(setId) {
    if (!isPlainObject(state.listening[setId])) state.listening[setId] = { answers: {}, submitted: false, revealed: false };
    const record = state.listening[setId];
    if (!isPlainObject(record.answers)) record.answers = {};
    if (typeof record.submitted !== 'boolean') record.submitted = false;
    if (typeof record.revealed !== 'boolean') record.revealed = false;
    return record;
  }

  function getReadingRecord(setId) {
    if (!isPlainObject(state.reading[setId])) state.reading[setId] = { answers: {}, submitted: false };
    const record = state.reading[setId];
    if (!isPlainObject(record.answers)) record.answers = {};
    if (typeof record.submitted !== 'boolean') record.submitted = false;
    return record;
  }

  function getCurrentListening() {
    return LISTENING.find(function (item) { return item.id === state.ui.listeningId; }) || LISTENING[0] || null;
  }

  function getCurrentReading() {
    return READING.find(function (item) { return item.id === state.ui.readingId; }) || READING[0] || null;
  }

  function countAnswers(questions, answers) {
    let count = 0;
    questions.forEach(function (question, index) {
      if (answers && answers[index] != null) count += 1;
    });
    return count;
  }

  function countCorrect(questions, answers) {
    let count = 0;
    questions.forEach(function (question, index) {
      if (answers && answers[index] === question.answer) count += 1;
    });
    return count;
  }

  function renderQuestionList(questions, answers, submitted) {
    return questions.map(function (question, questionIndex) {
      const chosen = answers ? answers[questionIndex] : undefined;
      const hasChosen = chosen != null;
      const options = question.options.map(function (optionText, optionIndex) {
        const letter = String.fromCharCode(65 + optionIndex);
        let optionClass = 'option';
        let trailing = '';
        if (submitted) {
          if (optionIndex === question.answer) {
            optionClass += ' is-correct';
            trailing = '<span class="option-mark">' + icon('check') + '</span>';
          } else if (optionIndex === chosen) {
            optionClass += ' is-wrong';
            trailing = '<span class="option-mark">' + icon('x') + '</span>';
          } else {
            optionClass += ' is-muted';
          }
        } else if (optionIndex === chosen) {
          optionClass += ' is-selected';
        }
        return '<button type="button" class="' + optionClass + '" data-option="' + questionIndex + ':' + optionIndex + '" aria-pressed="' + (optionIndex === chosen) + '"' + (submitted ? ' disabled' : '') + '>' +
          '<span class="option-letter">' + letter + '</span>' +
          '<span class="option-text">' + escapeHtml(optionText) + '</span>' +
          trailing +
        '</button>';
      }).join('');
      const questionClass = submitted ? (hasChosen && chosen === question.answer ? ' is-correct' : ' is-wrong') : '';
      return '<article class="question' + questionClass + '">' +
        '<div class="question-title"><span class="question-number">' + (questionIndex + 1) + '</span><p>' + escapeHtml(question.q) + '</p></div>' +
        '<div class="options">' + options + '</div>' +
        (submitted ? '<div class="explain"><span class="explain-label">解析</span><p>' + escapeHtml(question.explain) + '</p></div>' : '') +
      '</article>';
    }).join('');
  }

  function renderResultSummary(score, total, redoId) {
    const pct = total ? Math.round((score / total) * 100) : 0;
    let message = '错题值得再看一遍，把定位和依据找出来。';
    if (score === total) message = '全对，状态很好。';
    else if (score >= total - 1) message = '只差一点，回看解析会更稳。';
    return '<div class="result-summary">' +
      '<div class="score-ring" style="--score:' + pct + '%"><span>' + score + '</span><small>/ ' + total + '</small></div>' +
      '<div class="result-copy"><strong>' + message + '</strong><p>正确答案与解析已展开，可以对照原文复盘。</p></div>' +
      '<button type="button" class="btn btn-outline btn-sm" id="' + redoId + '">' + icon('rotate') + '再做一遍</button>' +
    '</div>';
  }

  function bindQuestionOptions(container, record, questions, submitId, hintId) {
    if (!container) return;
    const submitButton = submitId ? document.getElementById(submitId) : null;
    const hint = hintId ? document.getElementById(hintId) : null;
    function updateSubmitState() {
      const answered = countAnswers(questions, record.answers);
      const complete = answered === questions.length;
      if (submitButton) submitButton.disabled = !complete;
      if (hint) {
        hint.textContent = complete
          ? '已全部作答，可以提交。'
          : '还有 ' + (questions.length - answered) + ' 题未作答。';
      }
    }
    container.addEventListener('click', function (event) {
      if (record.submitted) return;
      const option = event.target.closest('.option');
      if (!option) return;
      const parts = String(option.dataset.option || '').split(':').map(Number);
      const questionIndex = parts[0];
      const optionIndex = parts[1];
      if (!Number.isInteger(questionIndex) || !Number.isInteger(optionIndex)) return;
      record.answers[questionIndex] = optionIndex;
      saveState();
      const questionEl = option.closest('.question');
      if (questionEl) {
        $$('.option', questionEl).forEach(function (item) {
          const selected = item === option;
          item.classList.toggle('is-selected', selected);
          item.setAttribute('aria-pressed', String(selected));
        });
      }
      updateSubmitState();
    });
    updateSubmitState();
  }

  function submitQuestionSet(kind, set, record) {
    if (!set || !record || record.submitted) return;
    const questions = set.questions;
    if (countAnswers(questions, record.answers) < questions.length) {
      toast('还有题目没有作答。', 'error');
      return;
    }
    record.submitted = true;
    if (kind === 'listening') record.revealed = true;
    saveState();
    markDaily(kind, set.id);
    saveState();
    const score = countCorrect(questions, record.answers);
    const label = kind === 'listening' ? '听力' : '阅读';
    toast(label + '完成：答对 ' + score + ' / ' + questions.length + ' 题' + (score === questions.length ? '，全对！' : ''), score === questions.length ? 'success' : 'info');
    renderRoute({ scroll: false });
  }

  function resetQuestionSet(kind, setId) {
    const record = kind === 'listening' ? getListeningRecord(setId) : getReadingRecord(setId);
    record.answers = {};
    record.submitted = false;
    if (kind === 'listening') {
      record.revealed = false;
      if (ttsPlayer.active && ttsPlayer.setId === setId) stopListeningPlayback(true);
    }
    saveState();
    renderRoute({ scroll: false });
  }

  // =========================================================================
  // 听力
  // =========================================================================
  function renderTranscript(set, record) {
    return '<div class="transcript-wrap" id="transcript-wrap">' +
      set.script.map(function (line, index) {
        return '<div class="transcript-sentence" data-sentence="' + index + '">' +
          (line.speaker ? '<span class="speaker-tag">' + escapeHtml(line.speaker) + '</span>' : '') +
          '<p>' + escapeHtml(line.text) + '</p>' +
          '<button type="button" class="icon-btn sentence-play" data-listen-sentence="' + index + '" aria-label="从第 ' + (index + 1) + ' 句开始播放">' + icon('play') + '</button>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  function renderTranscriptLocked() {
    return '<div class="transcript-locked">' +
      '<span class="lock-icon">' + icon('headphones') + '</span>' +
      '<p>原文已隐藏，先专心上耳。</p>' +
      '<small>听完之后再显示原文核对；也可以在原文里点某一句单独播放。</small>' +
    '</div>';
  }

  function renderListening() {
    viewEl.dataset.listeningSet = '';
    const set = getCurrentListening();
    if (!set) {
      viewEl.innerHTML = pageHead({ eyebrow: 'LISTENING', title: '听力', description: '听力材料尚未加载。' });
      return;
    }
    state.ui.listeningId = set.id;
    viewEl.dataset.listeningSet = set.id;
    const record = getListeningRecord(set.id);
    const submitted = Boolean(record.submitted);
    const revealed = Boolean(record.revealed);
    const score = countCorrect(set.questions, record.answers);
    const active = ttsPlayer.active && ttsPlayer.setId === set.id;

    const setCards = LISTENING.map(function (item, index) {
      const itemRecord = getListeningRecord(item.id);
      const itemActive = item.id === set.id;
      return '<button type="button" class="set-card' + (itemActive ? ' is-active' : '') + '" data-listening-id="' + escapeHtml(item.id) + '" aria-pressed="' + itemActive + '">' +
        '<span class="set-index">' + pad2(index + 1) + '</span>' +
        '<span class="set-copy"><strong>' + escapeHtml(item.title) + '</strong><small>' + escapeHtml(item.subtitle) + '</small></span>' +
        '<span class="set-marker">' + (itemRecord.submitted ? icon('check') : '') + '</span>' +
      '</button>';
    }).join('');

    const rateButtons = TTS_RATES.map(function (rate) {
      return '<button type="button" class="rate-chip' + (Number(state.ui.listeningRate) === rate ? ' is-active' : '') + '" data-listen-rate="' + rate + '" aria-pressed="' + (Number(state.ui.listeningRate) === rate) + '">' + rate + '×</button>';
    }).join('');

    const player =
      '<section class="card listen-player reveal" style="--i:3">' +
        '<div class="listen-top">' +
          '<div class="listen-meta"><span class="tag tag--core">' + escapeHtml(set.type) + '</span><span class="meta-text">' + set.script.length + ' 句 · ' + set.questions.length + ' 题</span></div>' +
          '<h2>' + escapeHtml(set.title) + '</h2>' +
          '<p class="listen-intro">' + escapeHtml(set.intro) + '</p>' +
        '</div>' +
        '<div class="player-controls">' +
          '<button type="button" class="play-btn' + (active ? ' is-playing' : '') + '" id="listen-toggle" aria-label="' + (active ? '停止播放' : '播放全文') + '">' + icon(active ? 'stop' : 'play') + '<span>' + (active ? '停止播放' : '播放全文') + '</span></button>' +
          '<div class="rate-controls" role="group" aria-label="播放语速"><span>语速</span>' + rateButtons + '</div>' +
          '<button type="button" class="btn btn-outline btn-sm" id="reveal-transcript" aria-expanded="' + revealed + '">' + icon(revealed ? 'eye-off' : 'eye') + (revealed ? '隐藏原文' : '显示原文') + '</button>' +
        '</div>' +
        '<div class="player-status-row">' +
          '<span class="audio-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
          '<span id="listen-status">点击播放，开始精听</span>' +
          '<span class="player-voice">' + icon('volume') + '本机语音合成</span>' +
        '</div>' +
        (revealed ? renderTranscript(set, record) : renderTranscriptLocked()) +
      '</section>';

    const questions =
      '<section class="card question-panel reveal" style="--i:4">' +
        '<div class="question-head">' +
          '<div><p class="eyebrow">COMPREHENSION</p><h2>听力理解</h2></div>' +
          (submitted ? '<span class="done-chip">' + icon('check') + '已完成</span>' : '') +
        '</div>' +
        (submitted
          ? renderResultSummary(score, set.questions.length, 'redo-listening')
          : '<p class="question-tip">先听，再作答。全部选完后提交，正确答案和解析会展开。</p>') +
        '<div class="question-list" id="listening-questions">' + renderQuestionList(set.questions, record.answers, submitted) + '</div>' +
        (submitted
          ? ''
          : '<div class="question-submit">' +
              '<button type="button" class="btn btn-primary btn-block" id="submit-listening" disabled>提交答案</button>' +
              '<p class="submit-hint" id="listen-answer-hint"></p>' +
            '</div>') +
      '</section>';

    viewEl.innerHTML =
      pageHead({
        eyebrow: 'LISTENING',
        title: '听力',
        description: '让耳朵先进入英语。对话、篇章与讲座都由本机语音合成，不需要联网。',
        aside: '<span class="meta-pill">' + icon('headphones') + LISTENING.length + ' 组材料</span><span class="meta-pill">' + icon('volume') + '本机 AI 语音</span>'
      }) +
      '<div class="set-picker" role="group" aria-label="选择听力材料">' + setCards + '</div>' +
      '<div class="listening-stack">' + player + questions + '</div>';

    // 切换材料
    $$('[data-listening-id]', viewEl).forEach(function (button) {
      button.addEventListener('click', function () {
        if (button.dataset.listeningId === set.id) return;
        if (ttsPlayer.active) stopListeningPlayback(true);
        state.ui.listeningId = button.dataset.listeningId;
        saveState();
        renderRoute({ scroll: false });
      });
    });

    const toggle = document.getElementById('listen-toggle');
    if (toggle) toggle.addEventListener('click', function () { toggleListeningPlayback(set.id); });

    $$('[data-listen-rate]', viewEl).forEach(function (button) {
      button.addEventListener('click', function () { setListeningRate(Number(button.dataset.listenRate)); });
    });

    const revealButton = document.getElementById('reveal-transcript');
    if (revealButton) {
      revealButton.addEventListener('click', function () {
        record.revealed = !record.revealed;
        saveState();
        renderRoute({ scroll: false });
      });
    }

    $$('[data-listen-sentence]', viewEl).forEach(function (button) {
      button.addEventListener('click', function () {
        startListeningPlayback(set.id, Number(button.dataset.listenSentence));
      });
    });

    const questionPanel = document.getElementById('listening-questions');
    bindQuestionOptions(questionPanel, record, set.questions, 'submit-listening', 'listen-answer-hint');

    const submitButton = document.getElementById('submit-listening');
    if (submitButton) {
      submitButton.addEventListener('click', function () { submitQuestionSet('listening', set, record); });
    }
    const redoButton = document.getElementById('redo-listening');
    if (redoButton) {
      redoButton.addEventListener('click', function () { resetQuestionSet('listening', set.id); });
    }
  }

  // =========================================================================
  // 阅读
  // =========================================================================
  function renderReading() {
    viewEl.dataset.listeningSet = '';
    const set = getCurrentReading();
    if (!set) {
      viewEl.innerHTML = pageHead({ eyebrow: 'READING', title: '阅读', description: '阅读材料尚未加载。' });
      return;
    }
    state.ui.readingId = set.id;
    const record = getReadingRecord(set.id);
    const submitted = Boolean(record.submitted);
    const score = countCorrect(set.questions, record.answers);

    const setCards = READING.map(function (item, index) {
      const itemRecord = getReadingRecord(item.id);
      const itemActive = item.id === set.id;
      return '<button type="button" class="set-card' + (itemActive ? ' is-active' : '') + '" data-reading-id="' + escapeHtml(item.id) + '" aria-pressed="' + itemActive + '">' +
        '<span class="set-index">' + pad2(index + 1) + '</span>' +
        '<span class="set-copy"><strong>' + escapeHtml(item.title) + '</strong><small>' + escapeHtml(item.topic) + '</small></span>' +
        '<span class="set-marker">' + (itemRecord.submitted ? icon('check') : '') + '</span>' +
      '</button>';
    }).join('');

    const paragraphHtml = set.paragraphs.map(function (paragraph, index) {
      return '<p class="passage-paragraph"><span class="para-number" aria-hidden="true">' + pad2(index + 1) + '</span>' + escapeHtml(paragraph) + '</p>';
    }).join('');

    const vocabHtml = (set.vocab || []).map(function (item) {
      return '<span class="vocab-item"><strong>' + escapeHtml(item.word) + '</strong><span>' + escapeHtml(item.meaning) + '</span></span>';
    }).join('');

    const panel =
      '<section class="card question-panel reveal" style="--i:4">' +
        '<div class="question-head">' +
          '<div><p class="eyebrow">QUESTIONS</p><h2>阅读理解</h2></div>' +
          (submitted ? '<span class="done-chip">' + icon('check') + '已完成</span>' : '') +
        '</div>' +
        (submitted
          ? renderResultSummary(score, set.questions.length, 'redo-reading')
          : '<p class="question-tip">先读题干，再回到原文定位。选完后提交，看看自己为什么对、为什么错。</p>') +
        '<div class="question-list" id="reading-questions">' + renderQuestionList(set.questions, record.answers, submitted) + '</div>' +
        (submitted
          ? ''
          : '<div class="question-submit">' +
              '<button type="button" class="btn btn-primary btn-block" id="submit-reading" disabled>提交答案</button>' +
              '<p class="submit-hint" id="read-answer-hint"></p>' +
            '</div>') +
      '</section>';

    viewEl.innerHTML =
      pageHead({
        eyebrow: 'READING',
        title: '阅读',
        description: '三篇六级风格原创材料，练习观点判断、细节定位与推理。建议每篇 12 分钟。',
        aside: '<span class="meta-pill">' + icon('file-text') + READING.length + ' 篇材料</span><span class="meta-pill">' + icon('target') + '原创模拟题</span>'
      }) +
      '<div class="set-picker set-picker--three" role="group" aria-label="选择阅读材料">' + setCards + '</div>' +
      '<div class="reading-layout">' +
        '<article class="card reading-passage reveal" style="--i:3">' +
          '<div class="passage-top"><span class="tag tag--reading">' + escapeHtml(set.topic) + '</span><span class="meta-text">仔细阅读 · 原创模拟 · 建议 12 分钟</span></div>' +
          '<h2>' + escapeHtml(set.title) + '</h2>' +
          '<p class="passage-intro">' + escapeHtml(set.intro) + '</p>' +
          '<div class="passage-body">' + paragraphHtml + '</div>' +
          '<details class="passage-vocab">' +
            '<summary>' + icon('book') + '难点词汇（' + (set.vocab || []).length + '）' + icon('chevron-down') + '</summary>' +
            '<div class="vocab-grid">' + vocabHtml + '</div>' +
          '</details>' +
        '</article>' +
        '<aside class="reading-side">' +
          panel +
          '<p class="reading-note">' + icon('lightbulb') + '<span>做题时先标出题干关键词，再回原文找依据。正确选项通常是原文的同义改写。</span></p>' +
        '</aside>' +
      '</div>';

    $$('[data-reading-id]', viewEl).forEach(function (button) {
      button.addEventListener('click', function () {
        if (button.dataset.readingId === set.id) return;
        state.ui.readingId = button.dataset.readingId;
        saveState();
        renderRoute({ scroll: false });
      });
    });

    const questionPanel = document.getElementById('reading-questions');
    bindQuestionOptions(questionPanel, record, set.questions, 'submit-reading', 'read-answer-hint');

    const submitButton = document.getElementById('submit-reading');
    if (submitButton) {
      submitButton.addEventListener('click', function () { submitQuestionSet('reading', set, record); });
    }
    const redoButton = document.getElementById('redo-reading');
    if (redoButton) {
      redoButton.addEventListener('click', function () { resetQuestionSet('reading', set.id); });
    }
  }

  // =========================================================================
  // 写作
  // =========================================================================
  function getWritingRecord(promptId) {
    if (!isPlainObject(state.writing[promptId])) state.writing[promptId] = { text: '', updatedAt: null };
    const record = state.writing[promptId];
    if (typeof record.text !== 'string') record.text = '';
    if (record.updatedAt == null) record.updatedAt = null;
    return record;
  }

  function getTranslationRecord(itemId) {
    if (!isPlainObject(state.translation[itemId])) state.translation[itemId] = { text: '', updatedAt: null };
    const record = state.translation[itemId];
    if (typeof record.text !== 'string') record.text = '';
    if (record.updatedAt == null) record.updatedAt = null;
    return record;
  }

  function bindTextEditor(textarea, record, indicator, onChange) {
    if (!textarea) return;
    textarea.addEventListener('input', function () {
      record.text = textarea.value;
      record.updatedAt = new Date().toISOString();
      if (typeof onChange === 'function') onChange();
      if (indicator) indicator.textContent = '正在保存…';
      saveState();
      if (editorSaveTimer) clearTimeout(editorSaveTimer);
      editorSaveTimer = setTimeout(function () {
        saveState(true);
        if (indicator && indicator.isConnected) indicator.textContent = '已自动保存';
      }, 360);
    });
    textarea.addEventListener('blur', function () {
      saveState(true);
      if (indicator) indicator.textContent = '已自动保存';
    });
  }

  function bindModelPanel(buttonId, lockedId, contentId, showLabel, hideLabel) {
    const button = document.getElementById(buttonId);
    if (!button) return;
    button.addEventListener('click', function () {
      const content = document.getElementById(contentId);
      const locked = document.getElementById(lockedId);
      if (!content) return;
      const willShow = content.hidden;
      content.hidden = !willShow;
      if (locked) locked.hidden = willShow;
      button.innerHTML = icon(willShow ? 'eye-off' : 'eye') + (willShow ? hideLabel : showLabel);
      button.setAttribute('aria-expanded', String(willShow));
    });
  }

  function renderPromptChart(chart) {
    return '<div class="prompt-chart">' +
      '<p class="chart-caption">' + escapeHtml(chart.title) + '</p>' +
      chart.items.map(function (item) {
        return '<div class="mini-bar">' +
          '<span class="mini-bar-label"><strong>' + escapeHtml(item.label) + '</strong><small>' + escapeHtml(item.labelZh) + '</small></span>' +
          '<span class="mini-bar-track"><i style="width:' + clamp(Number(item.value) || 0, 0, 100) + '%"></i></span>' +
          '<span class="mini-bar-value">' + escapeHtml(item.value) + '%</span>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  function renderWriting() {
    const prompt = WRITING.find(function (item) { return item.id === state.ui.writingId; }) || WRITING[0];
    if (!prompt) {
      viewEl.innerHTML = pageHead({ eyebrow: 'WRITING', title: '写作', description: '写作题目尚未加载。' });
      return;
    }
    state.ui.writingId = prompt.id;
    const record = getWritingRecord(prompt.id);
    const wordCount = countEnglishWords(record.text);
    const loggedToday = isLoggedToday('writing', prompt.id);
    const threshold = 30;
    const sampleWords = countEnglishWords((prompt.sample || []).join(' '));
    const hintText = loggedToday
      ? '今日已完成，仍可以继续修改草稿。'
      : wordCount < threshold
        ? '至少写 ' + threshold + ' 词后即可记录今日完成；建议写到 ' + prompt.wordMin + '–' + prompt.wordMax + ' 词。'
        : '已达到记录门槛；建议目标 ' + prompt.wordMin + '–' + prompt.wordMax + ' 词。';
    const markDisabled = loggedToday || wordCount < threshold;

    const tabs = WRITING.map(function (item) {
      const active = item.id === prompt.id;
      return '<button type="button" class="prompt-tab' + (active ? ' is-active' : '') + '" data-writing-id="' + escapeHtml(item.id) + '" aria-pressed="' + active + '">' +
        '<span class="prompt-tab-type">' + escapeHtml(item.type) + '</span>' +
        '<strong>' + escapeHtml(item.title) + '</strong>' +
      '</button>';
    }).join('');

    const outline = (prompt.outline || []).map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('');
    const phrases = (prompt.phrases || []).map(function (item) {
      return '<li><span class="phrase-en">' + escapeHtml(item.en) + '</span><span class="phrase-zh">' + escapeHtml(item.zh) + '</span></li>';
    }).join('');
    const sampleHtml = (prompt.sample || []).map(function (paragraph) { return '<p>' + escapeHtml(paragraph) + '</p>'; }).join('');
    const notesHtml = (prompt.sampleNotes || []).map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('');

    viewEl.innerHTML =
      pageHead({
        eyebrow: 'WRITING',
        title: '写作',
        description: '先搭好框架，再落笔成文。每道题都配有思路、表达和一篇可对照的范文。',
        aside: '<span class="meta-pill">' + icon('pen') + WRITING.length + ' 道题</span><span class="meta-pill">' + icon('clock') + '建议 ' + prompt.timeMinutes + ' 分钟</span>'
      }) +
      '<div class="prompt-tabs reveal" style="--i:1" role="group" aria-label="选择题型">' + tabs + '</div>' +
      '<div class="writing-layout">' +
        '<div class="writing-main">' +
          '<article class="card prompt-card reveal" style="--i:2">' +
            '<div class="prompt-meta"><span class="tag tag--writing">' + escapeHtml(prompt.type) + '</span><span class="meta-text">' + prompt.wordMin + '–' + prompt.wordMax + ' 词</span></div>' +
            '<h2>' + escapeHtml(prompt.title) + '</h2>' +
            (prompt.quote ? '<blockquote class="prompt-quote"><p>“' + escapeHtml(prompt.quote) + '”</p><cite>— ' + escapeHtml(prompt.quoteBy) + '</cite></blockquote>' : '') +
            '<p class="prompt-zh">' + escapeHtml(prompt.promptZh) + '</p>' +
            '<p class="prompt-en">' + escapeHtml(prompt.promptEn) + '</p>' +
            (prompt.chart ? renderPromptChart(prompt.chart) : '') +
          '</article>' +
          '<section class="card editor-card reveal" style="--i:3">' +
            '<div class="editor-head">' +
              '<div><p class="eyebrow">YOUR ESSAY</p><h3>我的作文</h3></div>' +
              '<div class="editor-stats"><span id="writing-wordcount">' + wordCount + ' 词</span><span class="autosave" id="writing-autosave">自动保存</span></div>' +
            '</div>' +
            '<textarea class="editor" id="writing-editor" spellcheck="true" aria-label="作文输入区" placeholder="Start writing here...">' + escapeHtml(record.text) + '</textarea>' +
            '<div class="editor-foot">' +
              '<p class="editor-hint" id="writing-hint">' + escapeHtml(hintText) + '</p>' +
              '<div class="editor-actions">' +
                '<button type="button" class="btn btn-primary" id="mark-writing"' + (markDisabled ? ' disabled' : '') + '>' + icon('check') + (loggedToday ? '今日已完成' : '记录今日完成') + '</button>' +
              '</div>' +
            '</div>' +
          '</section>' +
        '</div>' +
        '<aside class="writing-guide">' +
          '<section class="card guide-card reveal" style="--i:4">' +
            '<p class="eyebrow">OUTLINE</p><h3>写作思路</h3>' +
            '<ol class="outline-list">' + outline + '</ol>' +
          '</section>' +
          '<section class="card guide-card reveal" style="--i:5">' +
            '<p class="eyebrow">USEFUL PHRASES</p><h3>实用表达</h3>' +
            '<ul class="phrase-list">' + phrases + '</ul>' +
          '</section>' +
          '<section class="card guide-card sample-card reveal" style="--i:6">' +
            '<div class="guide-head">' +
              '<div><p class="eyebrow">MODEL ESSAY</p><h3>参考范文 <span class="sample-words">约 ' + sampleWords + ' 词</span></h3></div>' +
              '<button type="button" class="btn btn-outline btn-sm" id="toggle-sample" aria-expanded="false">' + icon('eye') + '查看范文</button>' +
            '</div>' +
            '<div class="sample-locked" id="sample-locked">' +
              '<span class="lock-icon">' + icon('lock') + '</span>' +
              '<p>先自己写一遍，再对照范文。直接看范文容易产生“我会了”的错觉。</p>' +
            '</div>' +
            '<div class="sample-content" id="sample-content" hidden>' +
              sampleHtml +
              '<div class="sample-notes"><span class="answer-label">写法提示</span><ul>' + notesHtml + '</ul></div>' +
            '</div>' +
          '</section>' +
        '</aside>' +
      '</div>';

    $$('[data-writing-id]', viewEl).forEach(function (button) {
      button.addEventListener('click', function () {
        if (button.dataset.writingId === prompt.id) return;
        saveState(true);
        state.ui.writingId = button.dataset.writingId;
        saveState();
        renderRoute({ scroll: false });
      });
    });

    bindModelPanel('toggle-sample', 'sample-locked', 'sample-content', '查看范文', '收起范文');

    const editor = document.getElementById('writing-editor');
    const countEl = document.getElementById('writing-wordcount');
    const indicator = document.getElementById('writing-autosave');
    const hintEl = document.getElementById('writing-hint');
    const markButton = document.getElementById('mark-writing');
    function refreshWritingMeta() {
      const count = countEnglishWords(editor.value);
      if (countEl) countEl.textContent = count + ' 词';
      if (hintEl) {
        if (loggedToday) hintEl.textContent = '今日已完成，仍可以继续修改草稿。';
        else if (count < threshold) hintEl.textContent = '至少写 ' + threshold + ' 词后即可记录今日完成；建议写到 ' + prompt.wordMin + '–' + prompt.wordMax + ' 词。';
        else hintEl.textContent = '已达到记录门槛；建议目标 ' + prompt.wordMin + '–' + prompt.wordMax + ' 词。';
      }
      if (markButton) markButton.disabled = loggedToday || count < threshold;
    }
    if (editor) {
      bindTextEditor(editor, record, indicator, refreshWritingMeta);
      refreshWritingMeta();
    }
    if (markButton) {
      markButton.addEventListener('click', function () {
        if (markButton.disabled) return;
        saveState(true);
        markDaily('writing', prompt.id);
        saveState();
        toast('写作练习已记录。', 'success');
        renderRoute({ scroll: false });
      });
    }
  }

  // =========================================================================
  // 翻译
  // =========================================================================
  function renderTranslation() {
    const item = TRANSLATION.find(function (entry) { return entry.id === state.ui.translationId; }) || TRANSLATION[0];
    if (!item) {
      viewEl.innerHTML = pageHead({ eyebrow: 'TRANSLATION', title: '翻译', description: '翻译材料尚未加载。' });
      return;
    }
    state.ui.translationId = item.id;
    const record = getTranslationRecord(item.id);
    const wordCount = countEnglishWords(record.text);
    const loggedToday = isLoggedToday('translation', item.id);
    const threshold = 20;
    const sourceLength = String(item.zh || '').replace(/\s+/g, '').length;
    const referenceWords = countEnglishWords((item.reference || []).join(' '));
    const hintText = loggedToday
      ? '今日已完成，仍可以继续修改译文。'
      : wordCount < threshold
        ? '至少写 ' + threshold + ' 词后即可记录今日完成；先独立翻译，再对照参考译文。'
        : '已达到记录门槛；可以对照参考译文检查信息是否完整、表达是否自然。';
    const markDisabled = loggedToday || wordCount < threshold;

    const tabs = TRANSLATION.map(function (entry) {
      const active = entry.id === item.id;
      return '<button type="button" class="prompt-tab' + (active ? ' is-active' : '') + '" data-translation-id="' + escapeHtml(entry.id) + '" aria-pressed="' + active + '">' +
        '<span class="prompt-tab-type">' + escapeHtml(entry.topic) + '</span>' +
        '<strong>' + escapeHtml(entry.title) + '</strong>' +
      '</button>';
    }).join('');

    const phrases = (item.phrases || []).map(function (phrase) {
      return '<li><span class="phrase-zh">' + escapeHtml(phrase.zh) + '</span><span class="phrase-en">' + escapeHtml(phrase.en) + '</span></li>';
    }).join('');
    const tips = (item.tips || []).map(function (tip) { return '<li>' + escapeHtml(tip) + '</li>'; }).join('');
    const referenceHtml = (item.reference || []).map(function (paragraph) { return '<p>' + escapeHtml(paragraph) + '</p>'; }).join('');

    viewEl.innerHTML =
      pageHead({
        eyebrow: 'TRANSLATION',
        title: '翻译',
        description: '汉译英不是逐字替换，而是重组信息。先独立成句，再对照参考译文修正。',
        aside: '<span class="meta-pill">' + icon('languages') + TRANSLATION.length + ' 篇材料</span><span class="meta-pill">' + icon('clock') + '建议 25 分钟</span>'
      }) +
      '<div class="prompt-tabs reveal" style="--i:1" role="group" aria-label="选择翻译材料">' + tabs + '</div>' +
      '<div class="translation-layout">' +
        '<div class="translation-main">' +
          '<article class="card prompt-card source-card reveal" style="--i:2">' +
            '<div class="prompt-meta"><span class="tag tag--translation">汉译英</span><span class="meta-text">建议 25 分钟</span><span class="meta-text">原文约 ' + sourceLength + ' 字</span></div>' +
            '<h2>' + escapeHtml(item.title) + '</h2>' +
            '<p class="source-text">' + escapeHtml(item.zh) + '</p>' +
          '</article>' +
          '<section class="card editor-card reveal" style="--i:3">' +
            '<div class="editor-head">' +
              '<div><p class="eyebrow">YOUR TRANSLATION</p><h3>我的译文</h3></div>' +
              '<div class="editor-stats"><span id="translation-wordcount">' + wordCount + ' 词</span><span class="autosave" id="translation-autosave">自动保存</span></div>' +
            '</div>' +
            '<textarea class="editor" id="translation-editor" spellcheck="true" aria-label="译文输入区" placeholder="Type your translation here...">' + escapeHtml(record.text) + '</textarea>' +
            '<div class="editor-foot">' +
              '<p class="editor-hint" id="translation-hint">' + escapeHtml(hintText) + '</p>' +
              '<div class="editor-actions">' +
                '<button type="button" class="btn btn-primary" id="mark-translation"' + (markDisabled ? ' disabled' : '') + '>' + icon('check') + (loggedToday ? '今日已完成' : '记录今日完成') + '</button>' +
              '</div>' +
            '</div>' +
          '</section>' +
        '</div>' +
        '<aside class="translation-guide">' +
          '<section class="card guide-card reveal" style="--i:4">' +
            '<p class="eyebrow">KEY PHRASES</p><h3>关键表达</h3>' +
            '<ul class="phrase-list phrase-list--cn">' + phrases + '</ul>' +
          '</section>' +
          '<section class="card guide-card sample-card reveal" style="--i:5">' +
            '<div class="guide-head">' +
              '<div><p class="eyebrow">REFERENCE</p><h3>参考译文 <span class="sample-words">约 ' + referenceWords + ' 词</span></h3></div>' +
              '<button type="button" class="btn btn-outline btn-sm" id="toggle-reference" aria-expanded="false">' + icon('eye') + '查看参考译文</button>' +
            '</div>' +
            '<div class="sample-locked" id="reference-locked">' +
              '<span class="lock-icon">' + icon('lock') + '</span>' +
              '<p>先把自己的译文写完，再打开参考译文。重点比较信息是否完整、句子之间是否连贯。</p>' +
            '</div>' +
            '<div class="sample-content" id="reference-content" hidden>' +
              referenceHtml +
              '<p class="reference-note">参考译文并非唯一答案。只要信息完整、语法正确、逻辑清楚，就是好的翻译。</p>' +
            '</div>' +
          '</section>' +
          '<section class="card guide-card reveal" style="--i:6">' +
            '<p class="eyebrow">TRANSLATION TIPS</p><h3>翻译提示</h3>' +
            '<ul class="tip-list">' + tips + '</ul>' +
          '</section>' +
        '</aside>' +
      '</div>';

    $$('[data-translation-id]', viewEl).forEach(function (button) {
      button.addEventListener('click', function () {
        if (button.dataset.translationId === item.id) return;
        saveState(true);
        state.ui.translationId = button.dataset.translationId;
        saveState();
        renderRoute({ scroll: false });
      });
    });

    bindModelPanel('toggle-reference', 'reference-locked', 'reference-content', '查看参考译文', '收起参考译文');

    const editor = document.getElementById('translation-editor');
    const countEl = document.getElementById('translation-wordcount');
    const indicator = document.getElementById('translation-autosave');
    const hintEl = document.getElementById('translation-hint');
    const markButton = document.getElementById('mark-translation');
    function refreshTranslationMeta() {
      const count = countEnglishWords(editor.value);
      if (countEl) countEl.textContent = count + ' 词';
      if (hintEl) {
        if (loggedToday) hintEl.textContent = '今日已完成，仍可以继续修改译文。';
        else if (count < threshold) hintEl.textContent = '至少写 ' + threshold + ' 词后即可记录今日完成；先独立翻译，再对照参考译文。';
        else hintEl.textContent = '已达到记录门槛；可以对照参考译文检查信息是否完整、表达是否自然。';
      }
      if (markButton) markButton.disabled = loggedToday || count < threshold;
    }
    if (editor) {
      bindTextEditor(editor, record, indicator, refreshTranslationMeta);
      refreshTranslationMeta();
    }
    if (markButton) {
      markButton.addEventListener('click', function () {
        if (markButton.disabled) return;
        saveState(true);
        markDaily('translation', item.id);
        saveState();
        toast('翻译练习已记录。', 'success');
        renderRoute({ scroll: false });
      });
    }
  }

  // =========================================================================
  // 学习记录
  // =========================================================================
  function countSubmitted(map, list) {
    return list.filter(function (item) { return isPlainObject(map[item.id]) && map[item.id].submitted === true; }).length;
  }

  function countDrafts(map, list) {
    return list.filter(function (item) { return isPlainObject(map[item.id]) && typeof map[item.id].text === 'string' && map[item.id].text.trim().length > 0; }).length;
  }

  function formatSessionStamp(session) {
    if (session.completedAt) {
      const date = new Date(session.completedAt);
      if (!Number.isNaN(date.getTime())) {
        return (date.getMonth() + 1) + ' 月 ' + date.getDate() + ' 日 ' + pad2(date.getHours()) + ':' + pad2(date.getMinutes());
      }
    }
    const date = parseDateKey(session.date);
    return (date.getMonth() + 1) + ' 月 ' + date.getDate() + ' 日';
  }

  function renderRecord() {
    const counts = getVocabCounts();
    const streak = getStreakInfo();
    const totalMinutes = sumTotalMinutes();
    const totalExercises = sumTotalExercises();
    const masteredPercent = counts.total ? Math.round((counts.masteredTotal / counts.total) * 100) : 0;

    const masterySegments = [
      { key: 'new', label: '未学', count: counts.new },
      { key: 'learning', label: '学习中', count: counts.learning },
      { key: 'known', label: '已掌握', count: counts.known },
      { key: 'mastered', label: '熟练', count: counts.mastered }
    ].map(function (segment) {
      const width = counts.total ? (segment.count / counts.total) * 100 : 0;
      return '<span class="mastery-seg mastery-seg--' + segment.key + '" style="width:' + width.toFixed(2) + '%" title="' + segment.label + ' ' + segment.count + ' 个"></span>';
    }).join('');
    const masteryLegend = [
      { key: 'new', label: '未学', count: counts.new },
      { key: 'learning', label: '学习中', count: counts.learning },
      { key: 'known', label: '已掌握', count: counts.known },
      { key: 'mastered', label: '熟练', count: counts.mastered }
    ].map(function (segment) {
      return '<li><span class="mastery-dot mastery-seg--' + segment.key + '"></span><span>' + segment.label + '</span><strong>' + segment.count + '</strong></li>';
    }).join('');

    const listeningSessions = sumActivityField('listening');
    const readingSessions = sumActivityField('reading');
    const writingSessions = sumActivityField('writing');
    const translationSessions = sumActivityField('translation');
    const practiceRows = [
      { icon: 'headphones', label: '听力', count: listeningSessions, note: '已练 ' + countSubmitted(state.listening, LISTENING) + ' / ' + LISTENING.length + ' 组' },
      { icon: 'file-text', label: '阅读', count: readingSessions, note: '已练 ' + countSubmitted(state.reading, READING) + ' / ' + READING.length + ' 篇' },
      { icon: 'pen', label: '写作', count: writingSessions, note: countDrafts(state.writing, WRITING) + ' 篇有草稿' },
      { icon: 'languages', label: '翻译', count: translationSessions, note: countDrafts(state.translation, TRANSLATION) + ' 篇有草稿' }
    ].map(function (row) {
      return '<div class="practice-row">' +
        '<span class="practice-icon">' + icon(row.icon) + '</span>' +
        '<span class="practice-copy"><strong>' + row.label + '</strong><small>' + row.note + '</small></span>' +
        '<span class="practice-count">' + row.count + '<small> 次</small></span>' +
      '</div>';
    }).join('');

    const recentSessions = state.sessions.slice(-5).reverse();
    const sessionsHtml = recentSessions.length
      ? '<ul class="session-list">' + recentSessions.map(function (session) {
          return '<li><span class="session-icon">' + icon('clock') + '</span><span class="session-copy"><strong>' + session.minutes + ' 分钟专注</strong><small>' + escapeHtml(formatSessionStamp(session)) + '</small></span><span class="session-tag">' + session.preset + ' 分钟</span></li>';
        }).join('') + '</ul>'
      : '<div class="empty-state empty-state--compact">' +
          '<span class="empty-icon">' + icon('clock') + '</span>' +
          '<h3>还没有专注记录</h3>' +
          '<p>开始一次专注，完成的时长会记在这里。</p>' +
          '<button type="button" class="btn btn-outline btn-sm" data-open-focus>开始专注</button>' +
        '</div>';

    viewEl.innerHTML =
      pageHead({
        eyebrow: 'PROGRESS',
        title: '学习记录',
        description: '把每天的小步积累起来看。数据只保存在当前浏览器，建议偶尔导出备份。',
        aside: '<span class="meta-pill">' + icon('calendar') + '目标日 ' + formatDateDot(state.settings.examDate) + '</span><span class="meta-pill">' + icon('flame') + '连续 ' + streak.current + ' 天</span>'
      }) +
      '<section class="stat-grid record-stats" aria-label="累计数据">' +
        '<div class="stat-card stat-card--plain reveal" style="--i:1">' +
          '<span class="stat-icon stat-icon--flame">' + icon('flame') + '</span>' +
          '<span class="stat-label">连续学习</span><span class="stat-value">' + streak.current + '<small>天</small></span><span class="stat-note">最长 ' + streak.best + ' 天 · 累计 ' + streak.days + ' 天</span>' +
        '</div>' +
        '<div class="stat-card stat-card--plain reveal" style="--i:2">' +
          '<span class="stat-icon stat-icon--gold">' + icon('clock') + '</span>' +
          '<span class="stat-label">专注总时长</span><span class="stat-value">' + totalMinutes + '<small>分钟</small></span><span class="stat-note">完成 ' + state.sessions.length + ' 次专注</span>' +
        '</div>' +
        '<div class="stat-card stat-card--plain reveal" style="--i:3">' +
          '<span class="stat-icon stat-icon--sage">' + icon('book') + '</span>' +
          '<span class="stat-label">已掌握词汇</span><span class="stat-value">' + counts.masteredTotal + '<small>/ ' + counts.total + ' 词</small></span><span class="stat-note">掌握率 ' + masteredPercent + '%</span>' +
        '</div>' +
        '<div class="stat-card stat-card--plain reveal" style="--i:4">' +
          '<span class="stat-icon stat-icon--ink">' + icon('sparkles') + '</span>' +
          '<span class="stat-label">专项练习</span><span class="stat-value">' + totalExercises + '<small>次</small></span><span class="stat-note">听力 · 阅读 · 写作 · 翻译</span>' +
        '</div>' +
      '</section>' +
      '<div class="record-grid">' +
        '<section class="card heat-card record-heat reveal" style="--i:5">' +
          '<div class="card-head"><div><p class="eyebrow">LEARNING FOOTPRINT</p><h2>学习足迹</h2></div><span class="card-meta">最近 26 周</span></div>' +
          renderHeatmap(26) +
          '<div class="heat-foot"><span>单词、练习和专注都会留下颜色。</span>' + renderHeatmapLegend() + '</div>' +
        '</section>' +
        '<section class="card mastery-card reveal" style="--i:6">' +
          '<div class="card-head"><div><p class="eyebrow">VOCABULARY</p><h2>词汇掌握</h2></div><span class="mastery-rate">' + masteredPercent + '%</span></div>' +
          '<p class="mastery-copy">已掌握与熟练合计占总词库的 ' + masteredPercent + '%。</p>' +
          '<div class="mastery-bar" role="img" aria-label="词汇掌握分布">' + masterySegments + '</div>' +
          '<ul class="mastery-legend">' + masteryLegend + '</ul>' +
        '</section>' +
      '</div>' +
      '<div class="record-grid record-grid--lower">' +
        '<section class="card practice-card reveal" style="--i:7">' +
          '<div class="card-head"><div><p class="eyebrow">PRACTICE</p><h2>专项练习</h2></div><span class="card-meta">累计次数</span></div>' +
          '<div class="practice-list">' + practiceRows + '</div>' +
        '</section>' +
        '<section class="card sessions-card reveal" style="--i:8">' +
          '<div class="card-head"><div><p class="eyebrow">FOCUS LOG</p><h2>最近专注</h2></div>' + (recentSessions.length ? '<button type="button" class="text-link text-link--button" data-open-focus>开始专注' + icon('plus') + '</button>' : '') + '</div>' +
          sessionsHtml +
        '</section>' +
      '</div>' +
      '<section class="card data-card reveal" style="--i:9">' +
        '<div class="data-copy"><p class="eyebrow">DATA &amp; BACKUP</p><h2>数据与设置</h2><p>学习记录保存在这台设备的浏览器中，不会自动同步到其他设备。换浏览器或清理缓存前，记得先导出备份。</p></div>' +
        '<div class="data-actions">' +
          '<button type="button" class="btn btn-outline" id="export-btn">' + icon('download') + '导出备份</button>' +
          '<button type="button" class="btn btn-outline" id="import-btn">' + icon('upload') + '导入备份</button>' +
          '<button type="button" class="btn btn-outline" data-open-settings>' + icon('sliders') + '学习设置</button>' +
          '<button type="button" class="btn btn-danger-ghost" id="reset-btn">' + icon('trash') + '清空数据</button>' +
        '</div>' +
      '</section>';

    const exportButton = document.getElementById('export-btn');
    if (exportButton) exportButton.addEventListener('click', exportData);
    const importButton = document.getElementById('import-btn');
    if (importButton) importButton.addEventListener('click', function () { importFileEl.click(); });
    const resetButton = document.getElementById('reset-btn');
    if (resetButton) resetButton.addEventListener('click', resetAllData);
  }

  const VIEWS = {
    home: renderHome,
    vocab: renderVocab,
    listening: renderListening,
    reading: renderReading,
    writing: renderWriting,
    translation: renderTranslation,
    record: renderRecord
  };

  // =========================================================================
  // 全局事件
  // =========================================================================
  function isTypingTarget(target) {
    if (!target || !target.tagName) return false;
    const tag = target.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
  }

  function handleDocumentClick(event) {
    const target = event.target && event.target.closest ? event.target.closest('[data-speak-word], [data-favorite], [data-reveal-card], [data-open-settings], [data-open-focus], [data-go]') : null;
    if (target) {
      if (target.hasAttribute('data-speak-word')) {
        event.preventDefault();
        speakText(target.dataset.speakWord, 0.9);
        return;
      }
      if (target.hasAttribute('data-favorite')) {
        event.preventDefault();
        toggleFavorite(target.dataset.favorite);
        return;
      }
      if (target.hasAttribute('data-reveal-card')) {
        event.preventDefault();
        revealCurrentCard();
        return;
      }
      if (target.hasAttribute('data-open-settings')) {
        event.preventDefault();
        openSettings();
        return;
      }
      if (target.hasAttribute('data-open-focus')) {
        event.preventDefault();
        openFocusPanel();
        return;
      }
      if (target.hasAttribute('data-go')) {
        event.preventDefault();
        go(target.dataset.go);
        return;
      }
    }
    if (event.target && event.target.closest && event.target.closest('.nav-link, .sidebar .brand')) closeMobileNav();
  }

  function handleOutsideClick(event) {
    if (!focusPanelOpen) return;
    const target = event.target;
    if (!target || !target.closest) return;
    if (target.closest('#focus-panel') || target.closest('#focus-fab') || target.closest('[data-open-focus]')) return;
    closeFocusPanel();
  }

  function handleGlobalKeydown(event) {
    if (event.key === 'Escape') {
      if (modalOpen) { event.preventDefault(); closeModal(); return; }
      if (focusPanelOpen) { event.preventDefault(); closeFocusPanel(); return; }
      if (document.body.classList.contains('nav-open')) { event.preventDefault(); closeMobileNav(); return; }
    }
    if (modalOpen) {
      if (event.key === 'Tab') trapModalFocus(event);
      return;
    }
    if (focusPanelOpen || document.body.classList.contains('nav-open')) return;
    if (isTypingTarget(event.target)) return;
    if (currentRoute !== 'vocab' || state.ui.vocabMode !== 'cards' || !vocabSession || vocabSession.done) return;
    const active = document.activeElement;
    const interactive = active && active.closest ? active.closest('button, a, input, textarea, select, summary, [contenteditable="true"]') : null;
    if (!vocabSession.revealed) {
      if ((event.code === 'Space' || event.key === ' ') && !interactive) {
        event.preventDefault();
        revealCurrentCard();
        return;
      }
      if (event.key === 'Enter' && active && active.id === 'flashcard') {
        event.preventDefault();
        revealCurrentCard();
        return;
      }
    } else if (event.key === '1' || event.key === '2' || event.key === '3') {
      event.preventDefault();
      rateCurrentWord(event.key === '1' ? 'again' : event.key === '2' ? 'hard' : 'good');
    }
  }

  function bindStaticEvents() {
    menuToggleEl.addEventListener('click', openMobileNav);
    const sidebarClose = document.getElementById('sidebar-close');
    if (sidebarClose) sidebarClose.addEventListener('click', closeMobileNav);
    drawerBackdropEl.addEventListener('click', closeMobileNav);
    const sidebarBrand = document.querySelector('.sidebar .brand');
    if (sidebarBrand) sidebarBrand.addEventListener('click', closeMobileNav);
    navEl.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeMobileNav();
    });

    focusFabEl.addEventListener('click', toggleFocusPanel);
    const focusClose = document.getElementById('focus-close');
    if (focusClose) focusClose.addEventListener('click', closeFocusPanel);
    focusPrimaryEl.addEventListener('click', toggleFocus);
    focusResetEl.addEventListener('click', resetFocus);
    $$('[data-focus-preset]').forEach(function (button) {
      button.addEventListener('click', function () { setFocusPreset(Number(button.dataset.focusPreset)); });
    });

    importFileEl.addEventListener('change', handleImportFile);
    document.addEventListener('click', handleDocumentClick);
    document.addEventListener('click', handleOutsideClick);
    document.addEventListener('keydown', handleGlobalKeydown);
    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('beforeunload', function () { saveState(true); });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 980) closeMobileNav();
    });
  }

  // =========================================================================
  // 启动
  // =========================================================================
  function init() {
    showStorageWarning();
    if (!viewEl || !WORDS.length || !LISTENING.length || !READING.length || !WRITING.length || !TRANSLATION.length) {
      if (viewEl) {
        viewEl.innerHTML = '<div class="fatal-error"><h1>数据文件没有完整加载</h1><p>请确认 index.html 与 assets 文件夹在同一个目录中，并且没有移动或删除里面的文件，然后重新打开页面。</p></div>';
      }
      return;
    }
    const rawRoute = getRawRoute();
    if (!ROUTE_MAP.has(rawRoute)) {
      try {
        window.history.replaceState(null, '', '#/home');
      } catch (error) {
        /* file:// 环境下极少数浏览器可能限制 replaceState，忽略即可。 */
      }
    }
    currentRoute = getRouteFromHash();
    bindStaticEvents();
    renderRoute({ scroll: true, animate: true });
    reconcileFocusTimer();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();



