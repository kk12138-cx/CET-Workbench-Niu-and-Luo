import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { buildVocabQuiz, type VocabQuizQuestion } from '../lib/quiz';
import { TAG_CLASS } from '../lib/labels';
import { useStudy } from '../state/StudyContext';
import { useToast } from '../state/ToastContext';
import type { VocabWord } from '../types';

interface QuizPanelProps {
  words: VocabWord[];
  onExit: () => void;
}

type Stage = 'intro' | 'playing' | 'result';

const LETTERS = ['A', 'B', 'C', 'D'];

export function QuizPanel({ words, onExit }: QuizPanelProps) {
  const { state, recordQuiz } = useStudy();
  const { notify } = useToast();
  const [stage, setStage] = useState<Stage>('intro');
  const [questions, setQuestions] = useState<VocabQuizQuestion[]>([]);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  const start = () => {
    const generated = buildVocabQuiz(words, state.wordProgress, 10);
    if (generated.length === 0) {
      notify('词库数据不足，暂时无法生成自测。', 'error');
      return;
    }
    setQuestions(generated);
    setAnswers(Array.from({ length: generated.length }, () => null));
    setCurrent(0);
    setSelected(null);
    setScore(0);
    setStage('playing');
  };

  const selectOption = (optionIndex: number) => {
    if (selected !== null) return;
    setSelected(optionIndex);
    setAnswers((previous) => {
      const next = [...previous];
      next[current] = optionIndex;
      return next;
    });
  };

  const goNext = () => {
    if (selected === null) return;
    const finalScore = questions.reduce(
      (total, question, index) =>
        total + (answers[index] === question.answer ? 1 : 0),
      0,
    );
    if (current + 1 < questions.length) {
      setCurrent((value) => value + 1);
      setSelected(null);
      return;
    }
    setScore(finalScore);
    recordQuiz(finalScore, questions.length);
    notify(`自测完成 · ${finalScore} / ${questions.length} 正确`);
    setStage('result');
  };

  if (stage === 'intro') {
    return (
      <div className="quiz-intro" data-testid="quiz-intro">
        <div className="quiz-intro-art" aria-hidden>
          <span className="quiz-intro-sun" />
          <span className="quiz-intro-card">Aa</span>
          <Sparkles className="quiz-intro-spark quiz-intro-spark--one" size={20} />
          <Sparkles className="quiz-intro-spark quiz-intro-spark--two" size={14} />
        </div>
        <div className="quiz-intro-copy">
          <span className="panel-kicker">QUICK CHECK</span>
          <h2>10 词小测，检验一下“眼熟”还是“真会”</h2>
          <p>
            从词库中随机抽取 10 个词，中英双向四选一。未掌握的词会优先出现，答完即刻看到解析与错词回顾。
          </p>
          <ul className="quiz-intro-points">
            <li>
              <CheckCircle2 size={16} aria-hidden />
              中英双向，避免只会“认脸”
            </li>
            <li>
              <CheckCircle2 size={16} aria-hidden />
              答完即批，附例句与词义解析
            </li>
            <li>
              <CheckCircle2 size={16} aria-hidden />
              完成一次即记入今日学习记录
            </li>
          </ul>
          <div className="quiz-intro-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={start}
              data-testid="quiz-start"
            >
              开始自测
              <ArrowRight size={17} aria-hidden />
            </button>
            <button type="button" className="btn btn-ghost" onClick={onExit}>
              回到闪卡
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'result') {
    const missed = questions.filter(
      (question, index) => answers[index] !== question.answer,
    );
    const accuracy = Math.round((score / questions.length) * 100);
    return (
      <div className="quiz-result" data-testid="quiz-result">
        <div className="quiz-result-head">
          <span className="quiz-result-icon" aria-hidden>
            <Trophy size={26} />
          </span>
          <div>
            <span className="panel-kicker">QUIZ COMPLETE</span>
            <h2>
              {score >= 9
                ? '词汇手感正热！'
                : score >= 7
                  ? '不错，再巩固一下就更稳。'
                  : '别急，多翻几遍就熟了。'}
            </h2>
          </div>
        </div>
        <div className="quiz-result-score">
          <strong>{score}</strong>
          <span>/ {questions.length}</span>
          <small>本轮正确率 {accuracy}%</small>
        </div>
        <p className="quiz-result-note">
          {missed.length === 0
            ? '全部答对，这一轮没有漏网之词。'
            : `有 ${missed.length} 个词值得再看一眼，已经帮你列在下面：`}
        </p>
        {missed.length > 0 && (
          <div className="quiz-missed">
            {missed.map((question) => (
              <div className="quiz-missed-item" key={question.id}>
                <strong>{question.word.word}</strong>
                <span>{question.word.phonetic}</span>
                <p>{question.word.meaning}</p>
              </div>
            ))}
          </div>
        )}
        <div className="quiz-result-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={start}
            data-testid="quiz-restart"
          >
            <RotateCcw size={16} aria-hidden />
            再测一次
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onExit}
          >
            回到闪卡
          </button>
        </div>
      </div>
    );
  }

  const question = questions[current];
  if (!question) {
    return (
      <div className="quiz-empty">
        <p>题目加载出了点问题。</p>
        <button type="button" className="btn btn-primary" onClick={start}>
          重新开始
        </button>
      </div>
    );
  }

  const isCorrect = selected === question.answer;
  const progress = Math.round(((current + 1) / questions.length) * 100);

  return (
    <div className="quiz-playing">
      <div className="quiz-topline">
        <button type="button" className="text-link" onClick={onExit}>
          <ArrowLeft size={15} aria-hidden />
          退出自测
        </button>
        <span className="quiz-counter">
          第 <strong>{current + 1}</strong> / {questions.length} 题
        </span>
      </div>
      <div
        className="progress quiz-progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={questions.length}
        aria-valuenow={current + 1}
        aria-label="自测进度"
      >
        <span style={{ width: `${progress}%` }} />
      </div>
      <article className="quiz-card">
        <div className="quiz-card-top">
          <span className="panel-kicker">QUICK CHECK</span>
          <span className={`tag tag--${TAG_CLASS[question.word.tag]}`}>
            {question.word.tag}
          </span>
        </div>
        <div className="quiz-prompt">
          <span className="quiz-prompt-label">
            {question.prompt === 'meaning'
              ? '选择最接近的中文释义'
              : '选择对应的英文单词'}
          </span>
          {question.prompt === 'meaning' ? (
            <div className="quiz-word-display">
              <strong>{question.word.word}</strong>
              <span className="phonetic">{question.word.phonetic}</span>
              <span className="quiz-pos">{question.word.partOfSpeech}</span>
            </div>
          ) : (
            <div className="quiz-word-display">
              <strong className="quiz-meaning-big">
                {question.word.meaning}
              </strong>
            </div>
          )}
        </div>
        <div className="quiz-options" role="group" aria-label="选择题选项">
          {question.options.map((option, optionIndex) => {
            const picked = selected === optionIndex;
            const answer = selected !== null && optionIndex === question.answer;
            const wrong = selected !== null && picked && !isCorrect;
            const classes = [
              'quiz-option',
              picked ? 'is-picked' : '',
              answer ? 'is-answer' : '',
              wrong ? 'is-wrong' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <button
                key={optionIndex}
                type="button"
                className={classes}
                disabled={selected !== null}
                aria-pressed={picked}
                onClick={() => selectOption(optionIndex)}
                data-testid={`quiz-option-${optionIndex}`}
              >
                <span className="option-letter">
                  {LETTERS[optionIndex] ?? optionIndex + 1}
                </span>
                <span className="option-text">{option}</span>
                {answer && <Check size={17} aria-hidden />}
                {wrong && <X size={17} aria-hidden />}
              </button>
            );
          })}
        </div>
        {selected !== null && (
          <div
            className={`quiz-feedback ${isCorrect ? 'is-ok' : 'is-bad'}`}
            aria-live="polite"
            data-testid="quiz-feedback"
          >
            <div className="quiz-feedback-head">
              {isCorrect ? (
                <>
                  <CheckCircle2 size={18} aria-hidden />
                  答对了
                </>
              ) : (
                <>
                  <XCircle size={18} aria-hidden />
                  差一点
                </>
              )}
              <span className="quiz-feedback-word">
                {question.word.word} · {question.word.phonetic}
              </span>
            </div>
            <p>{question.explanation}</p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={goNext}
              data-testid="quiz-next"
            >
              {current + 1 < questions.length ? '下一题' : '查看结果'}
              <ArrowRight size={15} aria-hidden />
            </button>
          </div>
        )}
      </article>
    </div>
  );
}
