import type { Difficulty, WordStatus, WordTag } from '../types';

export const TAG_CLASS: Record<WordTag, string> = {
  高频: 'high',
  核心: 'core',
  进阶: 'adv',
  易混: 'conf',
};

export function wordStatusLabel(status: WordStatus | undefined): string {
  if (status === 'mastered') return '已掌握';
  if (status === 'learning') return '学习中';
  return '未学';
}

export const DIFFICULTY_CLASS: Record<Difficulty, string> = {
  基础: 'easy',
  进阶: 'mid',
  挑战: 'hard',
};
