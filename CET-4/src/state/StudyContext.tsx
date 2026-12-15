import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { listeningExercises } from '../data/listening';
import { readingPassages } from '../data/reading';
import { translationPrompts, writingPrompts } from '../data/writing';
import { vocabulary } from '../data/vocabulary';
import {
  addDays,
  addDaysToKey,
  fromDateKey,
  toDateKey,
  WEEKDAY_SHORT,
} from '../lib/date';
import { percentage } from '../lib/text';
import type {
  ActivityEntry,
  ModuleKey,
  PageKey,
  StudyState,
  WordStatus,
} from '../types';
import {
  createDemoState,
  createEmptyState,
  isGlassLevel,
  loadState,
  saveState,
  type StudySettings,
} from './demo';

export type PlanId = 'vocab' | 'listening' | 'reading' | 'writing' | 'translation';

export interface PlanItem {
  id: PlanId;
  label: string;
  hint: string;
  done: boolean;
  route: PageKey;
  cta: string;
}

export interface WeeklyDay {
  date: string;
  weekday: string;
  dayNumber: number;
  minutes: number;
  isToday: boolean;
}

export interface StudyStats {
  totalMinutes: number;
  todayMinutes: number;
  masteredCount: number;
  learningCount: number;
  completedCount: number;
  readingCompleted: number;
  listeningCompleted: number;
  writingCompleted: number;
  translationCompleted: number;
  totalTasks: number;
  overallPercent: number;
  streak: number;
}

interface StudyContextValue {
  state: StudyState;
  now: Date;
  todayKey: string;
  plan: PlanItem[];
  dailyVocabCount: number;
  weekly: WeeklyDay[];
  weekTotal: number;
  streak: number;
  stats: StudyStats;
  assessWord: (wordId: string, status: WordStatus) => void;
  completeReading: (
    id: string,
    payload: { score: number; answers: number[] },
  ) => void;
  completeListening: (
    id: string,
    payload: { score: number; answers: number[] },
  ) => void;
  saveWritingDraft: (id: string, text: string) => void;
  completeWriting: (id: string, text: string, words: number) => void;
  saveTranslationDraft: (id: string, text: string) => void;
  completeTranslation: (id: string, text: string, words: number) => void;
  recordQuiz: (score: number, total: number) => void;
  updateSettings: (patch: Partial<StudySettings>) => void;
  resetProgress: (mode: 'fresh' | 'demo') => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

type NewActivity = Omit<ActivityEntry, 'id' | 'date' | 'timestamp'>;

function appendActivity(
  state: StudyState,
  entry: NewActivity,
  at: Date,
): StudyState {
  const date = toDateKey(at);
  if (entry.dedupeKey) {
    const existingIndex = state.activity.findIndex(
      (item) => item.date === date && item.dedupeKey === entry.dedupeKey,
    );
    if (existingIndex >= 0) {
      const activity = [...state.activity];
      const existing = activity[existingIndex];
      activity[existingIndex] = {
        ...existing,
        ...entry,
        id: existing.id,
        date,
        timestamp: existing.timestamp,
      };
      return { ...state, activity };
    }
  }
  const id = `act-${at.getTime().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
  return {
    ...state,
    activity: [
      ...state.activity,
      { ...entry, id, date, timestamp: at.toISOString() },
    ],
  };
}

function computeStreak(activity: ActivityEntry[], today: string): number {
  const days = new Set(activity.map((item) => item.date));
  let cursor = days.has(today) ? today : addDaysToKey(today, -1);
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = addDaysToKey(cursor, -1);
  }
  return count;
}

function buildWeekly(activity: ActivityEntry[], now: Date): WeeklyDay[] {
  const today = toDateKey(now);
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(fromDateKey(today), index - 6);
    const key = toDateKey(date);
    const minutes = activity
      .filter((item) => item.date === key)
      .reduce((total, item) => total + item.minutes, 0);
    return {
      date: key,
      weekday: WEEKDAY_SHORT[date.getDay()],
      dayNumber: date.getDate(),
      minutes,
      isToday: key === today,
    };
  });
}

export function StudyProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StudyState>(() => loadState());
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const todayKey = toDateKey(now);

  const assessWord = useCallback((wordId: string, status: WordStatus) => {
    const word = vocabulary.find((item) => item.id === wordId);
    if (!word) return;
    setState((previous) => {
      const at = new Date();
      const next: StudyState = {
        ...previous,
        wordProgress: { ...previous.wordProgress, [wordId]: status },
      };
      return appendActivity(
        next,
        {
          module: 'vocab',
          title: word.word,
          detail: status === 'mastered' ? '标记为已掌握' : '标记为再记一次',
          minutes: 1,
          amount: 1,
          dedupeKey: `vocab:${wordId}:${toDateKey(at)}`,
        },
        at,
      );
    });
  }, []);

  const completeReading = useCallback(
    (id: string, payload: { score: number; answers: number[] }) => {
      const passage = readingPassages.find((item) => item.id === id);
      if (!passage) return;
      setState((previous) => {
        const at = new Date();
        const date = toDateKey(at);
        const previousResult = previous.readingResults[id];
        const bestScore = previousResult
          ? Math.max(previousResult.score, payload.score)
          : payload.score;
        const total = passage.questions.length;
        const next: StudyState = {
          ...previous,
          readingResults: {
            ...previous.readingResults,
            [id]: {
              score: bestScore,
              total,
              completedAt: at.toISOString(),
              answers: payload.answers,
            },
          },
        };
        return appendActivity(
          next,
          {
            module: 'reading',
            title: `精读 · ${passage.titleZh}`,
            detail: `${payload.score} / ${total} 题`,
            minutes: passage.minutes,
            dedupeKey: `reading:${id}:${date}`,
          },
          at,
        );
      });
    },
    [],
  );

  const completeListening = useCallback(
    (id: string, payload: { score: number; answers: number[] }) => {
      const exercise = listeningExercises.find((item) => item.id === id);
      if (!exercise) return;
      setState((previous) => {
        const at = new Date();
        const date = toDateKey(at);
        const previousResult = previous.listeningResults[id];
        const bestScore = previousResult
          ? Math.max(previousResult.score, payload.score)
          : payload.score;
        const total = exercise.questions.length;
        const next: StudyState = {
          ...previous,
          listeningResults: {
            ...previous.listeningResults,
            [id]: {
              score: bestScore,
              total,
              completedAt: at.toISOString(),
              answers: payload.answers,
            },
          },
        };
        return appendActivity(
          next,
          {
            module: 'listening',
            title: `精听 · ${exercise.titleZh}`,
            detail: `${payload.score} / ${total} 题`,
            minutes: exercise.minutes,
            dedupeKey: `listening:${id}:${date}`,
          },
          at,
        );
      });
    },
    [],
  );

  const saveWritingDraft = useCallback((id: string, text: string) => {
    setState((previous) => ({
      ...previous,
      writingDrafts: {
        ...previous.writingDrafts,
        [id]: {
          text,
          updatedAt: new Date().toISOString(),
          completed: previous.writingDrafts[id]?.completed ?? false,
        },
      },
    }));
  }, []);

  const completeWriting = useCallback(
    (id: string, text: string, words: number) => {
      const prompt = writingPrompts.find((item) => item.id === id);
      if (!prompt) return;
      setState((previous) => {
        const at = new Date();
        const date = toDateKey(at);
        const next: StudyState = {
          ...previous,
          writingDrafts: {
            ...previous.writingDrafts,
            [id]: { text, updatedAt: at.toISOString(), completed: true },
          },
        };
        return appendActivity(
          next,
          {
            module: 'writing',
            title: `写作 · ${prompt.title}`,
            detail: `${words} 词`,
            minutes: prompt.minutes,
            dedupeKey: `writing:${id}:${date}`,
          },
          at,
        );
      });
    },
    [],
  );

  const saveTranslationDraft = useCallback((id: string, text: string) => {
    setState((previous) => ({
      ...previous,
      translationDrafts: {
        ...previous.translationDrafts,
        [id]: {
          text,
          updatedAt: new Date().toISOString(),
          completed: previous.translationDrafts[id]?.completed ?? false,
        },
      },
    }));
  }, []);

  const completeTranslation = useCallback(
    (id: string, text: string, words: number) => {
      const prompt = translationPrompts.find((item) => item.id === id);
      if (!prompt) return;
      setState((previous) => {
        const at = new Date();
        const date = toDateKey(at);
        const next: StudyState = {
          ...previous,
          translationDrafts: {
            ...previous.translationDrafts,
            [id]: { text, updatedAt: at.toISOString(), completed: true },
          },
        };
        return appendActivity(
          next,
          {
            module: 'translation',
            title: `翻译 · ${prompt.title}`,
            detail: `${words} 词`,
            minutes: prompt.minutes,
            dedupeKey: `translation:${id}:${date}`,
          },
          at,
        );
      });
    },
    [],
  );

  const recordQuiz = useCallback((score: number, total: number) => {
    setState((previous) => {
      const at = new Date();
      const date = toDateKey(at);
      return appendActivity(
        previous,
        {
          module: 'quiz',
          title: '词汇自测',
          detail: `${score} / ${total} 正确`,
          minutes: 5,
          amount: total,
          dedupeKey: `quiz:${date}`,
        },
        at,
      );
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<StudySettings>) => {
    setState((previous) => ({
      ...previous,
      name:
        patch.name !== undefined && patch.name.trim()
          ? patch.name.trim()
          : previous.name,
      targetDate:
        patch.targetDate && /^\d{4}-\d{2}-\d{2}$/.test(patch.targetDate)
          ? patch.targetDate
          : previous.targetDate,
      dailyWordGoal:
        typeof patch.dailyWordGoal === 'number' && patch.dailyWordGoal > 0
          ? patch.dailyWordGoal
          : previous.dailyWordGoal,
      glassLevel:
        patch.glassLevel !== undefined && isGlassLevel(patch.glassLevel)
          ? patch.glassLevel
          : previous.glassLevel,
    }));
  }, []);

  const resetProgress = useCallback((mode: 'fresh' | 'demo') => {
    setState((previous) => {
      const settings = {
        name: previous.name,
        targetDate: previous.targetDate,
        dailyWordGoal: previous.dailyWordGoal,
        glassLevel: previous.glassLevel,
      };
      return mode === 'demo'
        ? createDemoState(settings, new Date())
        : createEmptyState(settings, new Date());
    });
  }, []);

  const derived = useMemo(() => {
    const todayEntries = state.activity.filter((item) => item.date === todayKey);
    const dailyVocabCount = todayEntries
      .filter((item) => item.module === 'vocab')
      .reduce((total, item) => total + (item.amount ?? 1), 0);
    const hasToday = (modules: ModuleKey[]) =>
      todayEntries.some((item) => modules.includes(item.module));

    const readingCompleted = readingPassages.filter(
      (item) => state.readingResults[item.id],
    ).length;
    const listeningCompleted = listeningExercises.filter(
      (item) => state.listeningResults[item.id],
    ).length;
    const writingCompleted = writingPrompts.filter(
      (item) => state.writingDrafts[item.id]?.completed,
    ).length;
    const translationCompleted = translationPrompts.filter(
      (item) => state.translationDrafts[item.id]?.completed,
    ).length;
    const masteredCount = vocabulary.filter(
      (item) => state.wordProgress[item.id] === 'mastered',
    ).length;
    const learningCount = vocabulary.filter(
      (item) => state.wordProgress[item.id] === 'learning',
    ).length;
    const totalTasks =
      vocabulary.length +
      readingPassages.length +
      listeningExercises.length +
      writingPrompts.length +
      translationPrompts.length;
    const completedCount =
      readingCompleted +
      listeningCompleted +
      writingCompleted +
      translationCompleted;
    const weekly = buildWeekly(state.activity, now);
    const weekTotal = weekly.reduce((total, day) => total + day.minutes, 0);
    const streak = computeStreak(state.activity, todayKey);
    const totalMinutes = state.activity.reduce(
      (total, item) => total + item.minutes,
      0,
    );
    const todayMinutes = todayEntries.reduce(
      (total, item) => total + item.minutes,
      0,
    );

    const plan: PlanItem[] = [
      {
        id: 'vocab',
        label: '背单词',
        hint: `${dailyVocabCount} / ${state.dailyWordGoal} 词`,
        done: dailyVocabCount >= state.dailyWordGoal,
        route: 'vocabulary',
        cta: dailyVocabCount >= state.dailyWordGoal ? '复习' : '去背词',
      },
      {
        id: 'listening',
        label: '练听力',
        hint: '精听 1 篇',
        done: hasToday(['listening']),
        route: 'listening',
        cta: hasToday(['listening']) ? '再听' : '去精听',
      },
      {
        id: 'reading',
        label: '做阅读',
        hint: '精读 1 篇',
        done: hasToday(['reading']),
        route: 'reading',
        cta: hasToday(['reading']) ? '再读' : '去阅读',
      },
      {
        id: 'writing',
        label: '写一篇',
        hint: '完成 1 篇写作',
        done: hasToday(['writing']),
        route: 'writing',
        cta: hasToday(['writing']) ? '回看' : '去写作',
      },
      {
        id: 'translation',
        label: '练翻译',
        hint: '完成 1 段翻译',
        done: hasToday(['translation']),
        route: 'translation',
        cta: hasToday(['translation']) ? '回看' : '去翻译',
      },
    ];

    const stats: StudyStats = {
      totalMinutes,
      todayMinutes,
      masteredCount,
      learningCount,
      completedCount,
      readingCompleted,
      listeningCompleted,
      writingCompleted,
      translationCompleted,
      totalTasks,
      overallPercent: percentage(masteredCount + completedCount, totalTasks),
      streak,
    };

    return {
      plan,
      dailyVocabCount,
      weekly,
      weekTotal,
      streak,
      stats,
    };
  }, [state, now, todayKey]);

  const value: StudyContextValue = {
    state,
    now,
    todayKey,
    ...derived,
    assessWord,
    completeReading,
    completeListening,
    saveWritingDraft,
    completeWriting,
    saveTranslationDraft,
    completeTranslation,
    recordQuiz,
    updateSettings,
    resetProgress,
  };

  return (
    <StudyContext.Provider value={value}>{children}</StudyContext.Provider>
  );
}

export function useStudy(): StudyContextValue {
  const context = useContext(StudyContext);
  if (!context) {
    throw new Error('useStudy must be used within a StudyProvider');
  }
  return context;
}
