import { listeningExercises } from '../data/listening';
import { readingPassages } from '../data/reading';
import { vocabulary } from '../data/vocabulary';
import {
  addDaysToKey,
  fromDateKey,
  getDefaultTargetDate,
  startOfDay,
  toDateKey,
} from '../lib/date';
import type {
  ActivityEntry,
  ChoiceQuestion,
  ExerciseResult,
  GlassLevel,
  ModuleKey,
  StudyState,
  WordStatus,
} from '../types';

export const STORAGE_KEY = 'cet4-morning-desk-v1';
export const DEFAULT_NAME = 'Niu & Luo';
export const WORD_GOAL_OPTIONS = [10, 20, 30, 40];
export const GLASS_LEVEL_OPTIONS: {
  value: GlassLevel;
  label: string;
  hint: string;
}[] = [
  {
    value: 'ultra',
    label: '全透',
    hint: '几乎去掉玻璃的染色，只留磨砂、折射与边缘光',
  },
  {
    value: 'clear',
    label: '清透',
    hint: '一层轻薄的玻璃染色，背景清晰可见',
  },
  {
    value: 'standard',
    label: '标准',
    hint: '最初的液态玻璃平衡：可读性与通透感兼顾',
  },
  {
    value: 'dense',
    label: '浓郁',
    hint: '更白、更厚重的玻璃，内容与背景隔得更开',
  },
];

export function isGlassLevel(value: unknown): value is GlassLevel {
  return (
    value === 'ultra' ||
    value === 'clear' ||
    value === 'standard' ||
    value === 'dense'
  );
}

export interface StudySettings {
  name: string;
  targetDate: string;
  dailyWordGoal: number;
  glassLevel: GlassLevel;
}

export function getDefaultSettings(now: Date = new Date()): StudySettings {
  return {
    name: DEFAULT_NAME,
    targetDate: getDefaultTargetDate(now),
    dailyWordGoal: 20,
    glassLevel: 'ultra',
  };
}

export function createEmptyState(
  settings: Partial<StudySettings> = {},
  now: Date = new Date(),
): StudyState {
  const defaults = getDefaultSettings(now);
  return {
    version: 1,
    isDemo: false,
    name: settings.name?.trim() || defaults.name,
    targetDate: settings.targetDate || defaults.targetDate,
    dailyWordGoal: settings.dailyWordGoal || defaults.dailyWordGoal,
    glassLevel: settings.glassLevel ?? defaults.glassLevel,
    wordProgress: {},
    readingResults: {},
    listeningResults: {},
    writingDrafts: {},
    translationDrafts: {},
    activity: [],
  };
}

function buildResult(
  questions: ChoiceQuestion[],
  wrongCount: number,
  completedAt: Date,
): ExerciseResult {
  const wrong = Math.min(Math.max(0, wrongCount), questions.length);
  const answers = questions.map((question, index) => {
    if (index < wrong) {
      return (question.answer + 1) % question.options.length;
    }
    return question.answer;
  });
  return {
    score: questions.length - wrong,
    total: questions.length,
    completedAt: completedAt.toISOString(),
    answers,
  };
}

/**
 * A friendly first-run state: one week of example study records, two completed
 * reading passages, two completed listening exercises and a partially finished
 * daily plan. It is clearly labelled as sample data in the UI and can be reset
 * or reloaded from settings.
 */
export function createDemoState(
  settings: Partial<StudySettings> = {},
  now: Date = new Date(),
): StudyState {
  const base = createEmptyState(settings, now);
  const today = toDateKey(now);
  const dayKey = (offset: number) => addDaysToKey(today, offset);
  const dayStart = startOfDay(now).getTime();

  const todayAt = (minutesAgo: number): Date => {
    const stamp = Math.max(dayStart + 60_000, now.getTime() - minutesAgo * 60_000);
    return new Date(stamp);
  };
  const pastAt = (offset: number, hour: number, minute = 0): Date => {
    const date = fromDateKey(dayKey(offset));
    date.setHours(hour, minute, 0, 0);
    return date;
  };

  let sequence = 0;
  const activity: ActivityEntry[] = [];
  const addActivity = (
    date: string,
    timestamp: Date,
    module: ModuleKey,
    title: string,
    detail: string,
    minutes: number,
    extra: { amount?: number; dedupeKey?: string } = {},
  ) => {
    sequence += 1;
    activity.push({
      id: `demo-${date}-${module}-${sequence}`,
      date,
      timestamp: timestamp.toISOString(),
      module,
      title,
      detail,
      minutes,
      ...extra,
    });
  };

  // Reusable lookups keep demo titles aligned with the real content files.
  const readingById = new Map(readingPassages.map((item) => [item.id, item]));
  const listeningById = new Map(listeningExercises.map((item) => [item.id, item]));

  const reading1 = readingById.get('r1');
  const reading2 = readingById.get('r2');
  const listening1 = listeningById.get('l1');
  const listening2 = listeningById.get('l2');

  const readingResults: Record<string, ExerciseResult> = {};
  const listeningResults: Record<string, ExerciseResult> = {};

  // Earlier in the week: vocab + listening / reading sessions.
  addActivity(
    dayKey(-6),
    pastAt(-6, 20, 0),
    'vocab',
    '词汇闪卡',
    '12 个单词',
    12,
    { amount: 12, dedupeKey: `vocab:demo:${dayKey(-6)}` },
  );
  if (listening2) {
    const stamp = pastAt(-6, 20, 25);
    const result = buildResult(listening2.questions, 1, stamp);
    listeningResults[listening2.id] = result;
    addActivity(
      dayKey(-6),
      stamp,
      'listening',
      `精听 · ${listening2.titleZh}`,
      `${result.score} / ${result.total} 题`,
      listening2.minutes,
      { dedupeKey: `listening:${listening2.id}:${dayKey(-6)}` },
    );
  }

  addActivity(
    dayKey(-5),
    pastAt(-5, 19, 30),
    'vocab',
    '词汇闪卡',
    '20 个单词',
    20,
    { amount: 20, dedupeKey: `vocab:demo:${dayKey(-5)}` },
  );
  if (reading2) {
    const stamp = pastAt(-5, 20, 5);
    const result = buildResult(reading2.questions, 2, stamp);
    readingResults[reading2.id] = result;
    addActivity(
      dayKey(-5),
      stamp,
      'reading',
      `精读 · ${reading2.titleZh}`,
      `${result.score} / ${result.total} 题`,
      reading2.minutes,
      { dedupeKey: `reading:${reading2.id}:${dayKey(-5)}` },
    );
  }

  addActivity(
    dayKey(-4),
    pastAt(-4, 19, 50),
    'vocab',
    '词汇闪卡',
    '16 个单词',
    16,
    { amount: 16, dedupeKey: `vocab:demo:${dayKey(-4)}` },
  );
  addActivity(
    dayKey(-4),
    pastAt(-4, 20, 15),
    'quiz',
    '词汇自测',
    '8 / 10 正确',
    8,
    { amount: 10, dedupeKey: `quiz:${dayKey(-4)}` },
  );

  addActivity(
    dayKey(-3),
    pastAt(-3, 20, 10),
    'vocab',
    '词汇闪卡',
    '18 个单词',
    18,
    { amount: 18, dedupeKey: `vocab:demo:${dayKey(-3)}` },
  );
  addActivity(
    dayKey(-3),
    pastAt(-3, 20, 40),
    'quiz',
    '词汇自测',
    '7 / 10 正确',
    7,
    { amount: 10, dedupeKey: `quiz:${dayKey(-3)}` },
  );

  addActivity(
    dayKey(-2),
    pastAt(-2, 20, 30),
    'vocab',
    '词汇闪卡',
    '20 个单词',
    20,
    { amount: 20, dedupeKey: `vocab:demo:${dayKey(-2)}` },
  );

  addActivity(
    dayKey(-1),
    pastAt(-1, 21, 10),
    'vocab',
    '词汇闪卡',
    '20 个单词',
    20,
    { amount: 20, dedupeKey: `vocab:demo:${dayKey(-1)}` },
  );
  addActivity(
    dayKey(-1),
    pastAt(-1, 21, 35),
    'quiz',
    '词汇自测',
    '8 / 10 正确',
    6,
    { amount: 10, dedupeKey: `quiz:${dayKey(-1)}` },
  );

  // Today: a partly completed plan — vocab 8/20, listening done, reading done.
  addActivity(
    today,
    todayAt(55),
    'vocab',
    '词汇闪卡',
    '新学 6 词 · 复习 2 词',
    8,
    { amount: 8, dedupeKey: `vocab:demo:${today}` },
  );
  if (listening1) {
    const stamp = todayAt(35);
    const result = buildResult(listening1.questions, 0, stamp);
    listeningResults[listening1.id] = result;
    addActivity(
      today,
      stamp,
      'listening',
      `精听 · ${listening1.titleZh}`,
      `${result.score} / ${result.total} 题`,
      listening1.minutes,
      { dedupeKey: `listening:${listening1.id}:${today}` },
    );
  }
  if (reading1) {
    const stamp = todayAt(15);
    const result = buildResult(reading1.questions, 1, stamp);
    readingResults[reading1.id] = result;
    addActivity(
      today,
      stamp,
      'reading',
      `精读 · ${reading1.titleZh}`,
      `${result.score} / ${result.total} 题`,
      reading1.minutes,
      { dedupeKey: `reading:${reading1.id}:${today}` },
    );
  }

  const wordProgress: Record<string, WordStatus> = {};
  const masteredIds = new Set<string>([
    ...Array.from({ length: 10 }, (_, index) => `v${String(index + 1).padStart(3, '0')}`),
    ...Array.from({ length: 8 }, (_, index) => `v${String(index + 21).padStart(3, '0')}`),
  ]);
  const learningIds = new Set<string>(
    Array.from({ length: 6 }, (_, index) => `v${String(index + 11).padStart(3, '0')}`),
  );
  for (const word of vocabulary) {
    if (masteredIds.has(word.id)) wordProgress[word.id] = 'mastered';
    else if (learningIds.has(word.id)) wordProgress[word.id] = 'learning';
  }

  return {
    ...base,
    isDemo: true,
    wordProgress,
    readingResults,
    listeningResults,
    activity: activity.sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    ),
  };
}

function isValidDateKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function normalizeState(raw: Partial<StudyState>): StudyState {
  const now = new Date();
  const base = createEmptyState({}, now);
  if (!raw || typeof raw !== 'object') return base;
  const dailyWordGoal =
    typeof raw.dailyWordGoal === 'number' && raw.dailyWordGoal > 0
      ? raw.dailyWordGoal
      : base.dailyWordGoal;
  return {
    ...base,
    version: 1,
    isDemo: Boolean(raw.isDemo),
    name:
      typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : base.name,
    targetDate: isValidDateKey(raw.targetDate) ? raw.targetDate : base.targetDate,
    dailyWordGoal,
    glassLevel: isGlassLevel(raw.glassLevel) ? raw.glassLevel : base.glassLevel,
    wordProgress:
      raw.wordProgress && typeof raw.wordProgress === 'object' ? raw.wordProgress : {},
    readingResults:
      raw.readingResults && typeof raw.readingResults === 'object'
        ? raw.readingResults
        : {},
    listeningResults:
      raw.listeningResults && typeof raw.listeningResults === 'object'
        ? raw.listeningResults
        : {},
    writingDrafts:
      raw.writingDrafts && typeof raw.writingDrafts === 'object'
        ? raw.writingDrafts
        : {},
    translationDrafts:
      raw.translationDrafts && typeof raw.translationDrafts === 'object'
        ? raw.translationDrafts
        : {},
    activity: Array.isArray(raw.activity) ? raw.activity : [],
  };
}

export function loadState(): StudyState {
  if (typeof window === 'undefined') return createDemoState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDemoState();
    const parsed = JSON.parse(raw) as Partial<StudyState>;
    if (!parsed || parsed.version !== 1) return createDemoState();
    return normalizeState(parsed);
  } catch {
    return createDemoState();
  }
}

export function saveState(state: StudyState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable in private mode; the workbench still works
    // for the current session.
  }
}
