import { vocabulary } from '../src/data/vocabulary.ts';
import { buildVocabQuiz } from '../src/lib/quiz.ts';

const segs = (s) =>
  s
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '')
    .split(/[；;，,、/]/)
    .map((x) => x.replace(/^[a-z./]+\s*/i, '').trim())
    .filter((x) => x.length >= 2 && !['名词', '动词', '形容词', '副词'].includes(x));
const norm = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s+(on|up|to|for|with|at|in|about|of)$/, '');

const issues = [];
let ambiguousMeaning = 0;
let ambiguousWord = 0;
let totalMeaning = 0;
let totalWord = 0;
const examples = new Map();
const runs = 4000;

for (let run = 0; run < runs; run += 1) {
  const progress = {};
  const qs = buildVocabQuiz(vocabulary, progress, 10);
  if (qs.length !== 10) issues.push(`run ${run}: got ${qs.length} questions`);
  qs.forEach((q, index) => {
    if (q.options.length !== 4) issues.push(`${q.id}: ${q.options.length} options`);
    if (new Set(q.options).size !== q.options.length) issues.push(`${q.id}: duplicate options`);
    if (q.options[q.answer] !== (q.prompt === 'meaning' ? q.word.meaning : q.word.word)) {
      issues.push(`${q.id}: wrong answer index`);
    }
    if (index % 2 !== 0 && q.prompt !== 'word') issues.push(`${q.id}: prompt mismatch`);
    if (index % 2 === 0 && q.prompt !== 'meaning') issues.push(`${q.id}: prompt mismatch`);
    if (q.prompt === 'meaning') {
      totalMeaning += 1;
      const correct = segs(q.word.meaning);
      for (const option of q.options) {
        if (option === q.word.meaning) continue;
        const other = vocabulary.find((w) => w.meaning === option);
        const shared = segs(option).filter((s) => correct.includes(s));
        if (shared.length) {
          ambiguousMeaning += 1;
          examples.set(`m|${q.word.word}|${other?.word}`, `${q.word.word} vs ${other?.word}: ${shared.join('/')}`);
          break;
        }
      }
    } else {
      totalWord += 1;
      for (const option of q.options) {
        if (option === q.word.word) continue;
        const other = vocabulary.find((w) => w.word === option);
        if (!other) continue;
        const targetSyn = q.word.synonyms.map(norm);
        const otherSyn = other.synonyms.map(norm);
        const related =
          targetSyn.includes(option.toLowerCase()) ||
          otherSyn.includes(q.word.word.toLowerCase()) ||
          segs(q.word.meaning).some((s) => segs(other.meaning).includes(s));
        if (related) {
          ambiguousWord += 1;
          examples.set(`w|${q.word.word}|${other.word}`, `${q.word.word} vs ${other.word}`);
          break;
        }
      }
    }
  });
}

console.log(`runs=${runs} issues=${issues.length}`);
if (issues.length) console.log(issues.slice(0, 10).join('\n'));
console.log({
  totalMeaning,
  ambiguousMeaning,
  pctMeaning: ((ambiguousMeaning / totalMeaning) * 100).toFixed(2),
  totalWord,
  ambiguousWord,
  pctWord: ((ambiguousWord / totalWord) * 100).toFixed(2),
});
console.log([...examples.values()].slice(0, 20).join('\n'));
