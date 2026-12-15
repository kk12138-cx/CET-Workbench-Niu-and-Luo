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
import { translationPrompts } from '../data/writing';
import { formatTimer } from '../lib/date';
import { DIFFICULTY_CLASS } from '../lib/labels';
import { countEnglishWords } from '../lib/text';
import { useStudy } from '../state/StudyContext';
import { useToast } from '../state/ToastContext';
import type { TranslationPrompt } from '../types';

interface TranslationProps {
  sub?: string;
}

const MIN_WORDS = 40;
const TARGET_MIN = 80;
const TARGET_MAX = 130;

export function Translation({ sub }: TranslationProps) {
  const prompt =
    translationPrompts.find((item) => item.id === sub) ?? translationPrompts[0];
  return <TranslationWorkspace key={prompt.id} prompt={prompt} />;
}

function TranslationWorkspace({ prompt }: { prompt: TranslationPrompt }) {
  const { state, stats, completeTranslation, saveTranslationDraft } = useStudy();
  const { notify } = useToast();
  const draft = state.translationDrafts[prompt.id];
  const [text, setText] = useState(draft?.text ?? '');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [showReference, setShowReference] = useState(false);

  const completed = Boolean(draft?.completed);
  const words = countEnglishWords(text);
  const inRange = words >= TARGET_MIN && words <= TARGET_MAX;
  const canSubmit = words >= MIN_WORDS;
  const referenceWords = countEnglishWords(prompt.reference);
  const promptIndex = translationPrompts.findIndex(
    (item) => item.id === prompt.id,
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
    saveTranslationDraft(prompt.id, value);
  };

  const handleSubmit = () => {
    if (words < MIN_WORDS) {
      notify(`至少写满 ${MIN_WORDS} 词才能提交，当前还差 ${MIN_WORDS - words} 词。`, 'error');
      return;
    }
    completeTranslation(prompt.id, text, words);
    notify('翻译已完成，并记入今日学习记录。');
  };

  return (
    <div className="page-translation" data-testid="translation-page">
      <PageHeading
        eyebrow="TRANSLATION"
        title="翻译"
        accent="Bridge two languages."
        description="三段中国文化、科技与生活主题的汉译英练习。先自己译，再对照参考译文与关键表达，看看哪一层意思还没落地。"
        actions={
          <div className="head-stats">
            <div className="head-stat">
              <span>已完成</span>
              <strong>
                {stats.translationCompleted}
                <small> / {translationPrompts.length}</small>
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

      <div className="prompt-tabs" role="group" aria-label="翻译题目">
        {translationPrompts.map((item, index) => {
          const done = Boolean(state.translationDrafts[item.id]?.completed);
          return (
            <a
              key={item.id}
              href={`#/translation/${item.id}`}
              className={`prompt-tab ${item.id === prompt.id ? 'is-active' : ''} ${
                done ? 'is-done' : ''
              }`}
              aria-current={item.id === prompt.id ? 'page' : undefined}
              data-testid={`translation-tab-${item.id}`}
            >
              <span className="prompt-tab-index">0{index + 1}</span>
              <span className="prompt-tab-copy">
                <small>汉译英</small>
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
          className="write-prompt-card trans-source-card"
          role="complementary"
          aria-label="翻译原文与提示"
        >
          <div className="write-prompt-head">
            <span className="panel-kicker">
              TRANSLATION TASK 0{promptIndex + 1}
            </span>
            <div className="write-prompt-tags">
              <span className="listen-type">汉译英</span>
              <span
                className={`tag tag--diff-${DIFFICULTY_CLASS[prompt.difficulty]}`}
              >
                {prompt.difficulty}
              </span>
            </div>
          </div>
          <h2 className="write-prompt-title">{prompt.title}</h2>
          <p className="trans-meta">
            {prompt.topic} · 建议 {prompt.minutes} 分钟
          </p>

          <div className="trans-source">
            <span className="write-label">中文原文</span>
            <p>{prompt.source}</p>
          </div>

          <details className="write-expressions" open>
            <summary>
              <span>关键表达</span>
              <small>{prompt.keyPhrases.length} 组</small>
            </summary>
            <ul>
              {prompt.keyPhrases.map((item) => (
                <li key={item.zh}>
                  <strong>{item.zh}</strong>
                  <span>{item.en}</span>
                </li>
              ))}
            </ul>
          </details>

          <div className="trans-tips">
            <span className="write-label">
              <Lightbulb size={14} aria-hidden />
              翻译提示
            </span>
            <ul>
              {prompt.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>
        </Glass>

        <section className="write-workspace" aria-label="翻译作答区">
          <Glass variant="regular" className="write-editor-card">
            <div className="write-editor-head">
              <div>
                <span className="panel-kicker">YOUR TRANSLATION</span>
                <h2>你的译文</h2>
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
              <div className="done-banner" data-testid="translation-done">
                <CheckCircle2 size={17} aria-hidden />
                这段翻译已完成，并记入今日学习记录。可以继续润色，或对照参考译文检查漏译。
              </div>
            )}

            <label className="sr-only" htmlFor="translation-editor">
              翻译作答
            </label>
            <textarea
              id="translation-editor"
              className="write-textarea write-textarea--translation"
              value={text}
              onChange={handleChange}
              placeholder="Translate the passage into English here..."
              spellCheck={false}
              data-testid="translation-editor"
            />

            <div className="write-editor-foot">
              <div className="word-meter">
                <span
                  className={`word-count ${
                    inRange ? 'is-good' : words >= MIN_WORDS ? 'is-ok' : 'is-low'
                  }`}
                  data-testid="translation-word-count"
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
                  onClick={() => setShowReference((value) => !value)}
                  aria-pressed={showReference}
                  data-testid="toggle-reference"
                >
                  <BookOpen size={16} aria-hidden />
                  {showReference ? '收起参考译文' : '参考译文'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!canSubmit}
                  onClick={handleSubmit}
                  data-testid="submit-translation"
                >
                  <CheckCircle2 size={16} aria-hidden />
                  {completed ? '更新完成记录' : '完成翻译'}
                </button>
              </div>
            </div>
          </Glass>

          {showReference && (
            <Glass
              variant="regular"
              className="sample-card sample-card--reference"
              role="region"
              aria-labelledby="reference-title"
              data-testid="reference-translation"
            >
              <div className="sample-head">
                <div>
                  <span className="panel-kicker">REFERENCE</span>
                  <h2 id="reference-title">参考译文</h2>
                </div>
                <span className="sample-wordcount">{referenceWords} 词</span>
              </div>
              <div className="sample-body sample-body--reference">
                <p>{prompt.reference}</p>
              </div>
              <div className="sample-notes">
                <span className="write-label">对照时重点看</span>
                <ul>
                  {prompt.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
              <p className="sample-foot">
                翻译没有唯一答案。对照参考译文时，重点检查信息是否完整、时态是否一致、搭配是否自然。
              </p>
            </Glass>
          )}
        </section>
      </div>
    </div>
  );
}
