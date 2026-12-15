import { useEffect, useState } from 'react';
import { Glass } from 'glisse';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock3,
  FileText,
  Lightbulb,
  ListChecks,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';
import { PageHeading } from '../components/PageHeading';
import { QuestionList } from '../components/QuestionList';
import { readingPassages } from '../data/reading';
import { formatTimer } from '../lib/date';
import { DIFFICULTY_CLASS } from '../lib/labels';
import { useStudy } from '../state/StudyContext';
import { useToast } from '../state/ToastContext';
import type { ReadingPassage } from '../types';

interface ReadingProps {
  sub?: string;
}

export function Reading({ sub }: ReadingProps) {
  const passage = sub
    ? readingPassages.find((item) => item.id === sub)
    : undefined;
  if (passage) return <ReadingPractice key={passage.id} passage={passage} />;
  return <ReadingList />;
}

function ReadingList() {
  const { state } = useStudy();
  const results = readingPassages
    .map((passage) => state.readingResults[passage.id])
    .filter(Boolean);
  const average =
    results.length > 0
      ? (
          results.reduce((total, result) => total + result.score, 0) /
          results.length
        ).toFixed(1)
      : '—';

  return (
    <div className="page-reading" data-testid="reading-list">
      <PageHeading
        eyebrow="READING ROOM"
        title="阅读"
        accent="Read between the lines."
        description="三篇四级风格原创短文，限时阅读、即时批改，再把关键词和错题一起吃透。"
        actions={
          <div className="head-stats">
            <div className="head-stat">
              <span>已完成</span>
              <strong>
                {results.length}
                <small> / {readingPassages.length}</small>
              </strong>
            </div>
            <div className="head-stat">
              <span>平均得分</span>
              <strong>
                {average}
                <small> / 5</small>
              </strong>
            </div>
          </div>
        }
      />

      <div className="reading-grid">
        {readingPassages.map((passage, index) => {
          const result = state.readingResults[passage.id];
          return (
            <a
              key={passage.id}
              href={`#/reading/${passage.id}`}
              className={`reading-card reading-card--${index} ${
                result ? 'is-done' : ''
              }`}
              data-testid={`reading-card-${passage.id}`}
            >
              <Glass variant="regular" interactive className="reading-card-glass">
              <div className="reading-card-top">
                <span className="reading-index">
                  0{index + 1}
                  <small> / 0{readingPassages.length}</small>
                </span>
                <span
                  className={`tag tag--diff-${DIFFICULTY_CLASS[passage.difficulty]}`}
                >
                  {passage.difficulty}
                </span>
                {result && (
                  <span className="done-badge">
                    <CheckCircle2 size={14} aria-hidden />
                    已完成
                  </span>
                )}
              </div>
              <span className="reading-topic">{passage.topic}</span>
              <h2 className="reading-card-title">{passage.title}</h2>
              <p className="reading-card-title-zh">{passage.titleZh}</p>
              <p className="reading-card-intro">{passage.intro}</p>
              <div className="reading-card-keywords" aria-label="关键词">
                {passage.keyWords.slice(0, 3).map((item) => (
                  <span key={item.word}>{item.word}</span>
                ))}
              </div>
              <div className="reading-card-meta">
                <span>
                  <FileText size={14} aria-hidden />
                  {passage.wordCount} 词
                </span>
                <span>
                  <Clock3 size={14} aria-hidden />
                  建议 {passage.minutes} 分钟
                </span>
                <span>
                  <ListChecks size={14} aria-hidden />
                  {passage.questions.length} 题
                </span>
              </div>
              <div className="reading-card-foot">
                {result ? (
                  <span className="best-score">
                    最佳 {result.score} / {result.total} 题
                  </span>
                ) : (
                  <span className="reading-card-state">还没开始</span>
                )}
                <span className="reading-card-cta">
                  {result ? '再读一遍' : '开始阅读'}
                  <ArrowRight size={15} aria-hidden />
                </span>
              </div>
              </Glass>
            </a>
          );
        })}
      </div>

      <Glass
        variant="regular"
        className="reading-tips"
        role="region"
        aria-labelledby="reading-tips-title"
      >
        <div className="reading-tips-head">
          <span className="section-kicker">HOW TO READ</span>
          <h2 id="reading-tips-title">阅读小贴士</h2>
        </div>
        <div className="reading-tips-grid">
          <div className="reading-tip">
            <span className="reading-tip-icon">
              <Target size={18} aria-hidden />
            </span>
            <div>
              <strong>先扫题干，带着问题读</strong>
              <p>圈出题干里的关键词，读文章时就知道该在哪里放慢速度。</p>
            </div>
          </div>
          <div className="reading-tip">
            <span className="reading-tip-icon">
              <Lightbulb size={18} aria-hidden />
            </span>
            <div>
              <strong>留意转折与态度词</strong>
              <p>but、however、yet 后面往往藏着作者真正想说的话。</p>
            </div>
          </div>
          <div className="reading-tip">
            <span className="reading-tip-icon">
              <BookOpen size={18} aria-hidden />
            </span>
            <div>
              <strong>回原文定位，再下结论</strong>
              <p>每个正确选项都能在原文里找到依据，不要只凭印象选。</p>
            </div>
          </div>
        </div>
      </Glass>
    </div>
  );
}

function ReadingPractice({ passage }: { passage: ReadingPassage }) {
  const { state, completeReading } = useStudy();
  const { notify } = useToast();
  const total = passage.questions.length;
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    Array.from({ length: total }, () => null),
  );
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [seconds, setSeconds] = useState(0);

  const result = state.readingResults[passage.id];
  const currentIndex = readingPassages.findIndex(
    (item) => item.id === passage.id,
  );
  const nextPassage =
    readingPassages[(currentIndex + 1) % readingPassages.length];
  const answeredCount = answers.filter((value) => value !== null).length;
  const allAnswered = answeredCount === total;
  const unanswered = total - answeredCount;

  useEffect(() => {
    if (submitted) return;
    const timer = window.setInterval(() => {
      setSeconds((value) => value + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [submitted]);

  const handleSelect = (questionIndex: number, optionIndex: number) => {
    if (submitted) return;
    setAnswers((previous) => {
      const next = [...previous];
      next[questionIndex] = optionIndex;
      return next;
    });
  };

  const handleSubmit = () => {
    if (!allAnswered || submitted) return;
    const finalAnswers = answers.map((value) => value ?? 0);
    const finalScore = passage.questions.reduce(
      (sum, question, index) =>
        sum + (finalAnswers[index] === question.answer ? 1 : 0),
      0,
    );
    setScore(finalScore);
    setSubmitted(true);
    completeReading(passage.id, { score: finalScore, answers: finalAnswers });
    notify(`阅读完成 · ${finalScore} / ${total} 题`);
  };

  const handleRetake = () => {
    setAnswers(Array.from({ length: total }, () => null));
    setSubmitted(false);
    setScore(0);
    setSeconds(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resultMessage =
    score === total
      ? '读得很透，每个题眼都抓住了。可以挑战下一篇了。'
      : score >= total - 1
        ? '完成得不错，把错题解析再读一遍，会更稳。'
        : score >= Math.ceil(total * 0.6)
          ? '大方向对了，回原文定位一下错题，答案会更清楚。'
          : '别急，对着解析把文章再读一遍，第二遍会顺很多。';

  return (
    <div className="page-reading page-reading--practice" data-testid="reading-practice">
      <div className="practice-topbar">
        <a className="back-link" href="#/reading">
          <ArrowLeft size={16} aria-hidden />
          返回阅读列表
        </a>
        <div className="practice-topmeta">
          {result && (
            <span className="best-pill">
              <Sparkles size={14} aria-hidden />
              历史最佳 {result.score} / {result.total}
            </span>
          )}
          <span className="timer-pill" data-testid="reading-timer">
            <Timer size={14} aria-hidden />
            {submitted ? '本次用时' : '阅读用时'} {formatTimer(seconds)}
          </span>
        </div>
      </div>

      <div className="read-layout">
        <Glass variant="regular" className="read-paper" role="article">
          <div className="read-paper-top">
            <span
              className={`tag tag--diff-${DIFFICULTY_CLASS[passage.difficulty]}`}
            >
              {passage.difficulty}
            </span>
            <span className="read-topic">{passage.topic}</span>
            <span className="read-paper-meta">
              <FileText size={14} aria-hidden />
              {passage.wordCount} 词 · 建议 {passage.minutes} 分钟
            </span>
          </div>
          <h1 className="read-title">{passage.title}</h1>
          <p className="read-title-zh">{passage.titleZh}</p>
          <div className="read-divider" aria-hidden>
            <span />
            <span />
            <span />
          </div>
          <div className="read-body">
            {passage.paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
          <details className="read-keywords">
            <summary>
              <span>
                <Bookmark size={16} aria-hidden />
                关键词与表达
              </span>
              <small>{passage.keyWords.length} 个</small>
            </summary>
            <div className="keyword-grid">
              {passage.keyWords.map((item) => (
                <div className="keyword-item" key={item.word}>
                  <strong>{item.word}</strong>
                  <span>{item.meaning}</span>
                </div>
              ))}
            </div>
          </details>
        </Glass>

        <Glass
          variant="regular"
          className="read-question-panel"
          role="complementary"
          aria-label="阅读题目"
        >
          <div className="question-panel-head">
            <div>
              <span className="panel-kicker">QUESTIONS</span>
              <h2>阅读理解</h2>
            </div>
            <span className="question-count">
              {answeredCount} / {total} 已作答
            </span>
          </div>

          {submitted && (
            <div
              className={`result-banner ${
                score === total
                  ? 'is-perfect'
                  : score >= total - 1
                    ? 'is-good'
                    : 'is-ok'
              }`}
              data-testid="reading-result"
              role="status"
            >
              <span className="result-banner-icon" aria-hidden>
                {score === total ? (
                  <Sparkles size={22} />
                ) : (
                  <CheckCircle2 size={22} />
                )}
              </span>
              <div className="result-banner-copy">
                <span className="panel-kicker">READING RESULT</span>
                <h3>
                  答对 {score} / {total} 题
                </h3>
                <p>{resultMessage}</p>
              </div>
            </div>
          )}

          <QuestionList
            questions={passage.questions}
            answers={answers}
            submitted={submitted}
            onSelect={handleSelect}
            idPrefix="reading"
          />

          {!submitted ? (
            <div className="submit-bar">
              <p className="submit-hint">
                {allAnswered
                  ? '全部作答完成，可以提交答案了。'
                  : `还有 ${unanswered} 题未作答，先读完再选。`}
              </p>
              <button
                type="button"
                className="btn btn-primary btn-lg btn-block"
                disabled={!allAnswered}
                onClick={handleSubmit}
                data-testid="submit-reading"
              >
                提交答案
                <CheckCircle2 size={17} aria-hidden />
              </button>
            </div>
          ) : (
            <div className="submit-bar submit-bar--done">
              <p className="submit-hint">
                本次得分已记录，{result ? '历史最佳' : '最佳成绩'}会自动保留。
              </p>
              <div className="result-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleRetake}
                  data-testid="retake-reading"
                >
                  <RotateCcw size={16} aria-hidden />
                  再读一遍
                </button>
                <a
                  className="btn btn-primary"
                  href={`#/reading/${nextPassage.id}`}
                  data-testid="next-reading"
                >
                  下一篇阅读
                  <ArrowRight size={16} aria-hidden />
                </a>
              </div>
            </div>
          )}
        </Glass>
      </div>
    </div>
  );
}
