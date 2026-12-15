export type WordTag = '高频' | '核心' | '进阶' | '易混';
export type Difficulty = '基础' | '进阶' | '挑战';

export interface VocabWord {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  example: string;
  exampleZh: string;
  collocations: string[];
  synonyms: string[];
  tag: WordTag;
}

export interface ChoiceQuestion {
  id: string;
  stem: string;
  options: string[];
  /** 0-based index of the correct option. */
  answer: number;
  explanation: string;
}

export interface KeyWord {
  word: string;
  meaning: string;
}

export interface ReadingPassage {
  id: string;
  title: string;
  titleZh: string;
  topic: string;
  difficulty: Difficulty;
  /** Approximate English word count of the passage body. */
  wordCount: number;
  /** Suggested time on task, in minutes. */
  minutes: number;
  intro: string;
  paragraphs: string[];
  questions: ChoiceQuestion[];
  keyWords: KeyWord[];
}

export type ListeningSpeaker = 'Narrator' | 'Man' | 'Woman';

export interface ListeningLine {
  speaker: ListeningSpeaker;
  text: string;
}

export interface ListeningExercise {
  id: string;
  type: '短篇新闻' | '长对话' | '听力篇章';
  title: string;
  titleZh: string;
  topic: string;
  difficulty: Difficulty;
  /** Display duration, e.g. "01:45". */
  duration: string;
  /** Suggested time on task, in minutes. */
  minutes: number;
  intro: string;
  script: ListeningLine[];
  questions: ChoiceQuestion[];
  keyWords: KeyWord[];
  tip: string;
}

export interface WritingPrompt {
  id: string;
  title: string;
  titleEn: string;
  type: '议论文' | '应用文' | '书信' | '图表作文';
  topic: string;
  difficulty: Difficulty;
  minutes: number;
  /** English exam-style directions shown to the learner. */
  direction: string;
  /** Word-count / task requirement, e.g. "Write at least 120 words but no more than 180 words." */
  requirement: string;
  outline: string[];
  usefulExpressions: { en: string; zh: string }[];
  sampleEssay: string;
  sampleNotes: string[];
}

export interface TranslationPrompt {
  id: string;
  title: string;
  topic: string;
  difficulty: Difficulty;
  minutes: number;
  source: string;
  reference: string;
  keyPhrases: { zh: string; en: string }[];
  tips: string[];
}

export type ModuleKey =
  | 'vocab'
  | 'listening'
  | 'reading'
  | 'writing'
  | 'translation'
  | 'quiz';

export type WordStatus = 'learning' | 'mastered';

export interface ExerciseResult {
  score: number;
  total: number;
  completedAt: string;
  answers: number[];
}

export interface Draft {
  text: string;
  updatedAt: string;
  completed: boolean;
}

export interface ActivityEntry {
  id: string;
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  /** ISO timestamp. */
  timestamp: string;
  module: ModuleKey;
  title: string;
  detail: string;
  minutes: number;
  amount?: number;
  /** Prevents double-counting the same task on the same day. */
  dedupeKey?: string;
}

export type GlassLevel = 'ultra' | 'clear' | 'standard' | 'dense';

export interface StudyState {
  version: 1;
  isDemo: boolean;
  name: string;
  targetDate: string;
  dailyWordGoal: number;
  glassLevel: GlassLevel;
  wordProgress: Record<string, WordStatus>;
  readingResults: Record<string, ExerciseResult>;
  listeningResults: Record<string, ExerciseResult>;
  writingDrafts: Record<string, Draft>;
  translationDrafts: Record<string, Draft>;
  activity: ActivityEntry[];
}

export type PageKey =
  | 'overview'
  | 'vocabulary'
  | 'listening'
  | 'reading'
  | 'writing'
  | 'translation'
  | 'report';

export interface Route {
  page: PageKey;
  sub?: string;
}
