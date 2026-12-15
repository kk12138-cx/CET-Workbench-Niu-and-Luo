import { useEffect, useState, type ChangeEvent } from 'react';
import { Glass } from 'glisse';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Lightbulb,
  Timer,
} from 'lucide-react';
import { PageHeading } from '../components/PageHeading';
import { writingPrompts } from '../data/writing';
import { formatTimer } from '../lib/date';
import { DIFFICULTY_CLASS } from '../lib/labels';
import { countEnglishWords } from '../lib/text';
import { useStudy } from '../state/StudyContext';
import { useToast } from '../state/ToastContext';
import type { WritingPrompt } from '../types';

interface WritingProps {
  sub?: string;
}

const MIN_WORDS = 80;
const TARGET_MIN = 120;
const TARGET_MAX = 180;

export function Writing({ sub }: WritingProps) {
  const prompt =
    writingPrompts.find((item) => item.id === sub) ?? writingPrompts[0];
  return <WritingWorkspace key={prompt.id} prompt={prompt} />;
}

function WritingWorkspace({ prompt }: { prompt: WritingPrompt }) {
  const { state, stats, completeWriting, saveWritingDraft } = useStudy();
  const { notify } = useToast();
  const draft = state.writingDrafts[prompt.id];
  const [text, setText] = useState(draft?.text ?? '');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [showSample, setShowSample] = useState(false);

  const completed = Boolean(draft?.completed);
  const words = countEnglishWords(text);
  const inRange = words >= TARGET_MIN && words <= TARGET_MAX;
  const canSubmit = words >= MIN_WORDS;
  const sampleWords = countEnglishWords(prompt.sampleEssay);
  const sampleParagraphs = prompt.sampleEssay
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const promptIndex = writingPrompts.findIndex((item) => item.id === prompt.id);
  const directionMentionsWordLimit = /\b(?:at least|no more than)\s+\d+\s+words?\b/i.test(
    prompt.direction,
  );

  useEffect(() => {
    if (!startedAt || completed) return;
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [startedAt, completed]);

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const value = event.target.value;
    setText(value);
    if (!startedAt && !completed && value.trim().length > 0) {
      setStartedAt(Date.now());
    }
    saveWritingDraft(prompt.id, value);
  };

  const handleSubmit = () => {
    if (words < MIN_WORDS) {
      notify(`至少写满 ${MIN_WORDS} 词才能提交，当前还差 ${MIN_WORDS - words} 词。`, 'error');
      return;
    }
    completeWriting(prompt.id, text, words);
    notify('写作已完成，并记入今日学习记录。');
  };

  return (
    <div className="page-writing" data-testid="writing-page">
      <PageHeading
        eyebrow="WRITING STUDIO"
        title="写作"
        accent="Make every word count."
        description="三道四级常考题型：议论文、书信与图表作文。限时写作、实时词数统计，写完再对照范文和点评。"
        actions={
          <div className="head-stats">
            <div className="head-stat">
              <span>已完成</span>
              <strong>
                {stats.writingCompleted}
                <small> / {writingPrompts.length}</small>
              </strong>
            </div>
            <div className="head-stat">
              <span>当前草稿</span>
              <strong>
                {words}
                <small> 词</small>
              </strong>
            </div>
          </div>
        }
      />

      <div className="prompt-tabs" role="group" aria-label="写作题目">
        {writingPrompts.map((item, index) => {
          const done = Boolean(state.writingDrafts[item.id]?.completed);
          return (
            <a
              key={item.id}
              href={`#/writing/${item.id}`}
              className={`prompt-tab ${item.id === prompt.id ? 'is-active' : ''} ${
                done ? 'is-done' : ''
              }`}
              aria-current={item.id === prompt.id ? 'page' : undefined}
              data-testid={`writing-tab-${item.id}`}
            >
              <span className="prompt-tab-index">0{index + 1}</span>
              <span className="prompt-tab-copy">
                <small>{item.type}</small>
                <strong>{item.title}</strong>
              </span>
              {done && (
                <CheckCircle2
                  className="prompt-tab-done"
                  size={17}
                  aria-label="已完成"
                />
              )}
            </a>
          );
        })}
      </div>

      <div className="write-layout">
        <Glass
          variant="regular"
          className="write-prompt-card"
          role="complementary"
          aria-label="写作题目与提示"
        >
          <div className="write-prompt-head">
            <span className="panel-kicker">
              WRITING TASK 0{promptIndex + 1}
            </span>
            <div className="write-prompt-tags">
              <span className="listen-type">{prompt.type}</span>
              <span
                className={`tag tag--diff-${DIFFICULTY_CLASS[prompt.difficulty]}`}
              >
                {prompt.difficulty}
              </span>
            </div>
          </div>
          <h2 className="write-prompt-title">{prompt.title}</h2>
          <p className="write-prompt-en">{prompt.titleEn}</p>

          <div className="write-direction">
            <span className="write-label">Directions</span>
            <p>{prompt.direction}</p>
            {!directionMentionsWordLimit && (
              <p className="write-requirement">{prompt.requirement}</p>
            )}
          </div>

          <div className="write-outline">
            <span className="write-label">写作提纲</span>
            <ol>
              {prompt.outline.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </div>

          <details className="write-expressions" open>
            <summary>
              <span>可用表达</span>
              <small>{prompt.usefulExpressions.length} 组</small>
            </summary>
            <ul>
              {prompt.usefulExpressions.map((item) => (
                <li key={item.en}>
                  <strong>{item.en}</strong>
                  <span>{item.zh}</span>
                </li>
              ))}
            </ul>
          </details>

          <p className="write-tip">
            <Lightbulb size={15} aria-hidden />
            先花三分钟列提纲，再动笔。开头亮明观点，中间分两点展开，结尾回扣主题。
          </p>
        </Glass>

        <section className="write-workspace" aria-label="写作草稿区">
          <Glass variant="regular" className="write-editor-card">
            <div className="write-editor-head">
              <div>
                <span className="panel-kicker">YOUR DRAFT</span>
                <h2>你的草稿</h2>
              </div>
              <div className="write-editor-meta">
                <span className="write-autosave">
                  <Check size={13} aria-hidden />
                  {text ? '草稿已自动保存' : '输入后自动保存'}
                </span>
                <span className="timer-pill">
                  <Timer size={14} aria-hidden />
                  {completed
                    ? '已完成'
                    : startedAt
                      ? `用时 ${formatTimer(elapsed)}`
                      : '计时未开始'}
                </span>
              </div>
            </div>

            {completed && (
              <div className="done-banner" data-testid="writing-done">
                <CheckCircle2 size={17} aria-hidden />
                这篇写作已完成，并记入今日学习记录。可以继续修改，或对照范文打磨表达。
              </div>
            )}

            <label className="sr-only" htmlFor="writing-editor">
              写作草稿
            </label>
            <textarea
              id="writing-editor"
              className="write-textarea"
              value={text}
              onChange={handleChange}
              placeholder="Start writing here...&#10;&#10;先花三分钟列提纲，再落笔成文。"
              spellCheck={false}
              data-testid="writing-editor"
            />

            <div className="write-editor-foot">
              <div className="word-meter">
                <span
                  className={`word-count ${
                    inRange ? 'is-good' : words >= MIN_WORDS ? 'is-ok' : 'is-low'
                  }`}
                  data-testid="writing-word-count"
                >
                  <strong>{words}</strong> 词
                </span>
                <span className="word-goal">
                  建议 {TARGET_MIN}–{TARGET_MAX} 词 · 至少 {MIN_WORDS} 词可提交
                  {words < MIN_WORDS ? `（还差 ${MIN_WORDS - words} 词）` : ''}
                </span>
              </div>
              <div className="write-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowSample((value) => !value)}
                  aria-pressed={showSample}
                  data-testid="toggle-sample"
                >
                  <BookOpen size={16} aria-hidden />
                  {showSample ? '收起范文' : '参考范文'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!canSubmit}
                  onClick={handleSubmit}
                  data-testid="submit-writing"
                >
                  <CheckCircle2 size={16} aria-hidden />
                  {completed ? '更新完成记录' : '完成写作'}
                </button>
              </div>
            </div>
          </Glass>

          {showSample && (
            <Glass
              variant="regular"
              className="sample-card"
              role="region"
              aria-labelledby="sample-essay-title"
              data-testid="sample-essay"
            >
              <div className="sample-head">
                <div>
                  <span className="panel-kicker">SAMPLE ESSAY</span>
                  <h2 id="sample-essay-title">参考范文</h2>
                </div>
                <span className="sample-wordcount">{sampleWords} 词</span>
              </div>
              <div className="sample-body">
                {sampleParagraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
              <div className="sample-notes">
                <span className="write-label">可以学什么</span>
                <ul>
                  {prompt.sampleNotes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>
              <p className="sample-foot">
                范文仅供结构与表达参考，考试时请写出自己的观点与细节，不要整篇套用。
              </p>
            </Glass>
          )}
        </section>
      </div>
    </div>
  );
}
