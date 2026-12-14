import type { VocabWord, WordStatus } from '../types';
import { shuffle } from './text.ts';

export interface VocabQuizQuestion {
  id: string;
  word: VocabWord;
  prompt: 'meaning' | 'word';
  stem: string;
  options: string[];
  answer: number;
  explanation: string;
}

const GENERIC_GLOSSES = new Set([
  '名词',
  '动词',
  '形容词',
  '副词',
  '介词',
  '连词',
  '代词',
  '数词',
  '冠词',
  '及物动词',
  '不及物动词',
  '可数名词',
  '不可数名词',
  '短语',
  '某人',
  '某物',
  '某事',
]);

/** Normalises an English synonym so "focus on" and "focus" compare equal. */
function normalizePhrase(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s+(on|up|to|for|with|at|in|about|of)$/, '');
}

/** Splits a Chinese meaning into sense segments, dropping parenthetical notes. */
function glossSegments(meaning: string): Set<string> {
  const cleaned = meaning
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '');
  return new Set(
    cleaned
      .split(/[；;，,、/]/)
      .map((segment) => segment.replace(/^[a-z./]+\s*/i, '').trim())
      .filter(
        (segment) => segment.length >= 2 && !GENERIC_GLOSSES.has(segment),
      ),
  );
}

function mentionsWord(text: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`, 'i').test(text);
}

/**
 * Two words are treated as "too close to use as each other's distractor" when
 * they are listed as synonyms, mention each other in their notes (the
 * confusable pairs), or share a Chinese sense segment. This keeps the quiz
 * unambiguous: for example, "maintain" should not appear as a distractor for
 * "sustain", and "relevant" should not offer significant's "有意义的".
 */
function isRelatedWord(
  target: VocabWord,
  candidate: VocabWord,
  glossCache: Map<string, Set<string>>,
): boolean {
  if (target.id === candidate.id) return true;
  const targetWord = target.word.toLowerCase();
  const candidateWord = candidate.word.toLowerCase();
  const targetSynonyms = target.synonyms.map(normalizePhrase);
  const candidateSynonyms = candidate.synonyms.map(normalizePhrase);
  if (
    targetSynonyms.includes(candidateWord) ||
    candidateSynonyms.includes(targetWord)
  ) {
    return true;
  }
  if (
    mentionsWord(target.meaning, candidateWord) ||
    mentionsWord(candidate.meaning, targetWord)
  ) {
    return true;
  }
  const targetGlosses = glossCache.get(target.id) ?? glossSegments(target.meaning);
  const candidateGlosses =
    glossCache.get(candidate.id) ?? glossSegments(candidate.meaning);
  for (const gloss of targetGlosses) {
    if (candidateGlosses.has(gloss)) return true;
  }
  return false;
}

/** Pick up to `size` distractors, preferring unrelated words. */
function pickDistractors(
  target: VocabWord,
  pool: VocabWord[],
  glossCache: Map<string, Set<string>>,
  size = 3,
): VocabWord[] {
  const shuffled = shuffle(pool);
  const unrelated = shuffled.filter(
    (item) => !isRelatedWord(target, item, glossCache),
  );
  const chosen = unrelated.slice(0, size);
  if (chosen.length < size) {
    for (const item of shuffled) {
      if (chosen.length >= size) break;
      if (!chosen.some((picked) => picked.id === item.id)) chosen.push(item);
    }
  }
  return chosen;
}

/**
 * Builds a short multiple-choice quiz. Words still being learned appear first,
 * followed by mastered words for review; each question alternates between
 * word → meaning and meaning → word.
 */
export function buildVocabQuiz(
  words: VocabWord[],
  progress: Record<string, WordStatus>,
  count = 10,
): VocabQuizQuestion[] {
  if (words.length < 4) return [];
  const active = shuffle(words.filter((word) => progress[word.id] !== 'mastered'));
  const review = shuffle(words.filter((word) => progress[word.id] === 'mastered'));
  const selected = [...active, ...review].slice(0, Math.min(count, words.length));
  const usedMeanings = new Set<string>();
  const glossCache = new Map(
    words.map((word) => [word.id, glossSegments(word.meaning)]),
  );

  return selected.map((word, index) => {
    const prompt: 'meaning' | 'word' = index % 2 === 0 ? 'meaning' : 'word';
    const pool = words.filter((item) => item.id !== word.id);

    if (prompt === 'meaning') {
      const available = pool.filter(
        (item) =>
          item.meaning !== word.meaning && !usedMeanings.has(item.meaning),
      );
      const chosen = pickDistractors(
        word,
        available.length >= 3 ? available : pool,
        glossCache,
      );
      const raw = [word.meaning, ...chosen.map((item) => item.meaning)];
      const options = shuffle(raw);
      usedMeanings.add(word.meaning);
      return {
        id: `quiz-${word.id}-${index}`,
        word,
        prompt,
        stem: `“${word.word}” 最接近下列哪个意思？`,
        options,
        answer: options.indexOf(word.meaning),
        explanation: `${word.word} ${word.phonetic} ${word.partOfSpeech} ${word.meaning}。例句：${word.example}`,
      };
    }

    const chosen = pickDistractors(
      word,
      pool.filter(
        (item) => item.word.toLowerCase() !== word.word.toLowerCase(),
      ),
      glossCache,
    );
    const raw = [word.word, ...chosen.map((item) => item.word)];
    const options = shuffle(raw);
    return {
      id: `quiz-${word.id}-${index}`,
      word,
      prompt,
      stem: `下列哪个单词最符合“${word.meaning}”？`,
      options,
      answer: options.indexOf(word.word),
      explanation: `${word.word} ${word.phonetic} ${word.partOfSpeech} ${word.meaning}。例句：${word.example}`,
    };
  });
}
