import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Flame,
  Headphones,
  Languages,
  Library,
  ListChecks,
  PenLine,
  Settings2,
  type LucideIcon,
} from 'lucide-react';
import { Glass, Progress } from 'glisse';
import { AudioButton } from '../components/AudioButton';
import { listeningExercises } from '../data/listening';
import { readingPassages } from '../data/reading';
import { translationPrompts, writingPrompts } from '../data/writing';
import { vocabulary } from '../data/vocabulary';
import {
  formatEnglishDay,
  formatExamDays,
  formatTargetDate,
  getDayOfYear,
  getDaysUntil,
  getGreeting,
} from '../lib/date';
import { useStudy, type PlanId } from '../state/StudyContext';

interface OverviewProps {
  onOpenSettings: () => void;
}

const PLAN_ICONS: Record<PlanId, LucideIcon> = {
  vocab: Library,
  listening: Headphones,
  reading: BookOpen,
  writing: PenLine,
  translation: Languages,
};

const PRIMARY_CTA: Record<PlanId, string> = {
  vocab: '继续背词',
  listening: '去练听力',
  reading: '开始阅读',
  writing: '开始写作',
  translation: '开始翻译',
};

export function Overview({ onOpenSettings }: OverviewProps) {
  const { state, now, plan, stats, streak, dailyVocabCount } = useStudy();
  const greeting = getGreeting(now.getHours());
  const doneCount = plan.filter((item) => item.done).length;
  const nextPlan = plan.find((item) => !item.done);
  const targetDays = getDaysUntil(state.targetDate, now);
  const countdown = formatExamDays(targetDays);
  const dailyWord = vocabulary[getDayOfYear(now) % vocabulary.length];

  const outputTotal = writingPrompts.length + translationPrompts.length;
  const outputDone = stats.writingCompleted + stats.translationCompleted;

  const nextWord =
    vocabulary.find((word) => state.wordProgress[word.id] !== 'mastered') ?? null;
  const nextListening =
    listeningExercises.find((item) => !state.listeningResults[item.id]) ?? null;
  const nextReading =
    readingPassages.find((item) => !state.readingResults[item.id]) ?? null;
  const nextWriting =
    writingPrompts.find((item) => !state.writingDrafts[item.id]?.completed) ??
    null;
  const nextTranslation =
    translationPrompts.find(
      (item) => !state.translationDrafts[item.id]?.completed,
    ) ?? null;

  const outputRoute = nextWriting
    ? 'writing'
    : nextTranslation
      ? 'translation'
      : 'writing';
  const outputCta = nextWriting
    ? '去写作'
    : nextTranslation
      ? '去翻译'
      : '回顾写译';
  const outputHint = nextWriting
    ? `下一题：${nextWriting.title}`
    : nextTranslation
      ? `下一题：${nextTranslation.title}`
      : '写作与翻译已全部完成，可以回看范文。';

  const heroRoute = nextPlan?.route ?? 'report';
  const heroCta = nextPlan
    ? nextPlan.id === 'vocab' && dailyVocabCount === 0
      ? '开始背词'
      : PRIMARY_CTA[nextPlan.id]
    : '去学习报告';

  const scrollToPlan = () => {
    document
      .getElementById('today-plan')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="page-overview" data-testid="dashboard">
      <section className="dash-hero">
        <div className="dash-hero-copy">
          <div className="dash-dayline">
            <span className="dash-day-en">{formatEnglishDay(now)}</span>
            <span className="dash-day-dot" aria-hidden />
            <span className="dash-day-status">
              今日清单 {doneCount} / {plan.length}
            </span>
          </div>
          <h1 className="dash-greeting">
            {greeting}，<span className="dash-name">{state.name}</span>。
          </h1>
          <p className="dash-lede">
            今天也来给四级添一块砖——把不会的词弄懂，把听不懂的句子听清。
            <em>Small steps, every day.</em>
          </p>
          <div className="dash-hero-actions">
            <a className="btn btn-primary btn-lg" href={`#/${heroRoute}`}>
              {heroCta}
              <ArrowRight size={18} aria-hidden />
            </a>
            <button
              type="button"
              className="btn btn-ghost btn-lg"
              onClick={scrollToPlan}
            >
              <ListChecks size={18} aria-hidden />
              查看今日清单
            </button>
          </div>
        </div>

        <Glass
          variant="regular"
          className={`countdown-card ${targetDays < 0 ? 'is-past' : ''}`}
          role="complementary"
          aria-label="目标考试日倒计时"
        >
          <div className="countdown-decor" aria-hidden>
            <span className="countdown-sun" />
            <span className="countdown-ring countdown-ring--one" />
            <span className="countdown-ring countdown-ring--two" />
          </div>
          <div className="countdown-head">
            <span className="countdown-kicker">
              <span className="countdown-dot" aria-hidden />
              TARGET · CET-4
            </span>
            <button
              type="button"
              className="countdown-edit"
              onClick={onOpenSettings}
              aria-label="调整目标考试日"
            >
              <Settings2 size={14} aria-hidden />
              调整
            </button>
          </div>
          <div className="countdown-main">
            <div className="countdown-number">
              {countdown.value}
              {targetDays >= 0 && <small>天</small>}
            </div>
            <p className="countdown-caption">{countdown.caption}</p>
            <p className="countdown-date">
              <CalendarDays size={15} aria-hidden />
              {formatTargetDate(state.targetDate)}
            </p>
          </div>
          <div className="countdown-foot">
            <span className="countdown-quote">“日拱一卒，功不唐捐。”</span>
            <span className="countdown-stamp" aria-hidden>
              KEEP
              <br />
              GOING
            </span>
          </div>
        </Glass>
      </section>

      <Glass
        variant="regular"
        className="stat-strip"
        aria-label="学习数据速览"
      >
        <div className="stat-item">
          <span className="stat-icon stat-icon--orange">
            <Clock3 size={18} aria-hidden />
          </span>
          <div>
            <span className="stat-label">今日专注</span>
            <span className="stat-value">
              {stats.todayMinutes}
              <small>分钟</small>
            </span>
          </div>
        </div>
        <div className="stat-item">
          <span className="stat-icon stat-icon--green">
            <Flame size={18} aria-hidden />
          </span>
          <div>
            <span className="stat-label">连续打卡</span>
            <span className="stat-value">
              {streak}
              <small>天</small>
            </span>
          </div>
        </div>
        <div className="stat-item">
          <span className="stat-icon stat-icon--gold">
            <Library size={18} aria-hidden />
          </span>
          <div>
            <span className="stat-label">已掌握词汇</span>
            <span className="stat-value">
              {stats.masteredCount}
              <small>/ {vocabulary.length} 词</small>
            </span>
          </div>
        </div>
        <div className="stat-item">
          <span className="stat-icon stat-icon--blue">
            <CheckCircle2 size={18} aria-hidden />
          </span>
          <div>
            <span className="stat-label">完成练习</span>
            <span className="stat-value">
              {stats.completedCount}
              <small>项</small>
            </span>
          </div>
        </div>
      </Glass>

      <div className="dash-main-grid">
        <Glass
          variant="regular"
          className="panel plan-card"
          id="today-plan"
          role="region"
          aria-labelledby="plan-title"
        >
          <div className="panel-head">
            <div>
              <span className="panel-kicker">TODAY&apos;S PLAN</span>
              <h2 className="panel-title" id="plan-title">
                今日清单
              </h2>
            </div>
            <div className="plan-summary">
              <div className="plan-summary-text">
                <strong>{doneCount}</strong>
                <span> / {plan.length} 已完成</span>
              </div>
              <Progress
                className="progress"
                value={doneCount}
                max={plan.length}
                aria-label="今日清单完成进度"
              />
            </div>
          </div>
          <ol className="plan-list">
            {plan.map((item) => {
              const Icon = PLAN_ICONS[item.id];
              return (
                <li key={item.id}>
                  <a
                    href={`#/${item.route}`}
                    className={`plan-row ${item.done ? 'is-done' : ''}`}
                    data-testid={`plan-${item.id}`}
                  >
                    <span className="plan-check" aria-hidden>
                      {item.done ? (
                        <Check size={14} />
                      ) : (
                        <span className="plan-check-dot" />
                      )}
                    </span>
                    <span className="plan-icon">
                      <Icon size={18} aria-hidden />
                    </span>
                    <span className="plan-copy">
                      <strong>{item.label}</strong>
                      <small>{item.hint}</small>
                    </span>
                    <span className="plan-status">
                      {item.done ? '已完成' : item.cta}
                      <ArrowUpRight size={14} aria-hidden />
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
          <p className="plan-footnote">
            <span className="plan-footnote-mark" aria-hidden>
              ✦
            </span>
            不追求一次做完，只求今天比昨天多懂一点。
          </p>
        </Glass>

        <Glass
          variant="regular"
          className="daily-word-card"
          aria-labelledby="daily-word-title"
          data-testid="daily-word"
        >
          <div className="daily-word-top">
            <span className="panel-kicker panel-kicker--dark">
              WORD OF THE DAY
            </span>
            <span className="daily-word-tag">{dailyWord.tag}</span>
          </div>
          <span className="daily-word-quote" aria-hidden>
            “
          </span>
          <div className="daily-word-main">
            <h2 className="daily-word" id="daily-word-title">
              {dailyWord.word}
            </h2>
            <div className="daily-word-meta">
              <span className="phonetic">{dailyWord.phonetic}</span>
              <span className="daily-word-pos">{dailyWord.partOfSpeech}</span>
              <AudioButton
                text={dailyWord.word}
                label={`朗读 ${dailyWord.word}`}
                variant="dark"
                size={17}
              />
            </div>
            <p className="daily-word-meaning">{dailyWord.meaning}</p>
          </div>
          <div className="daily-word-example">
            <p>{dailyWord.example}</p>
            <span>{dailyWord.exampleZh}</span>
          </div>
          <div className="daily-word-foot">
            <span className="daily-word-hint">
              <Sparkle /> 每天一个词，积少成多
            </span>
            <a className="text-link text-link--strong" href="#/vocabulary">
              去词汇库
              <ArrowUpRight size={15} aria-hidden />
            </a>
          </div>
        </Glass>
      </div>

      <section className="continue-section" aria-labelledby="continue-title">
        <div className="section-head">
          <div>
            <span className="section-kicker">PICK UP WHERE YOU LEFT OFF</span>
            <h2 className="section-title" id="continue-title">
              继续学习
            </h2>
          </div>
          <a className="text-link" href="#/report">
            查看学习报告
            <ArrowRight size={15} aria-hidden />
          </a>
        </div>

        <div className="module-grid">
          <a
            href="#/vocabulary"
            className="module-card module-card--vocab"
            data-testid="module-vocab"
          >
            <Glass variant="regular" interactive className="module-card-glass">
            <div className="module-top">
              <span className="module-icon">
                <Library size={20} aria-hidden />
              </span>
              <span className="module-kicker">VOCABULARY</span>
              <span className="module-arrow" aria-hidden>
                <ArrowUpRight size={18} />
              </span>
            </div>
            <h3 className="module-title">词汇</h3>
            <p className="module-desc">
              {nextWord ? (
                <>
                  下一个词：<strong>{nextWord.word}</strong>
                </>
              ) : (
                '词库已全部掌握，去自测巩固一下吧。'
              )}
            </p>
            <div className="module-progress">
              <div className="module-progress-meta">
                <span>已掌握</span>
                <strong>
                  {stats.masteredCount} / {vocabulary.length}
                </strong>
              </div>
              <Progress
                className="progress progress--soft"
                value={stats.masteredCount}
                max={vocabulary.length}
                aria-label="词汇掌握进度"
              />
            </div>
            <span className="module-cta">
              继续背词
              <ArrowRight size={15} aria-hidden />
            </span>
            </Glass>
          </a>

          <a
            href="#/listening"
            className="module-card module-card--listening"
            data-testid="module-listening"
          >
            <Glass variant="regular" interactive className="module-card-glass">
            <div className="module-top">
              <span className="module-icon">
                <Headphones size={20} aria-hidden />
              </span>
              <span className="module-kicker">LISTENING</span>
              <span className="module-arrow" aria-hidden>
                <ArrowUpRight size={18} />
              </span>
            </div>
            <h3 className="module-title">听力</h3>
            <p className="module-desc">
              {nextListening ? (
                <>
                  下一篇：<strong>{nextListening.titleZh}</strong>
                </>
              ) : (
                '三篇精听都已完成，可以回听错题。'
              )}
            </p>
            <div className="module-progress">
              <div className="module-progress-meta">
                <span>已完成</span>
                <strong>
                  {stats.listeningCompleted} / {listeningExercises.length}
                </strong>
              </div>
              <Progress
                className="progress progress--soft"
                value={stats.listeningCompleted}
                max={listeningExercises.length}
                aria-label="听力完成进度"
              />
            </div>
            <span className="module-cta">
              {nextListening ? '去精听' : '回顾练习'}
              <ArrowRight size={15} aria-hidden />
            </span>
            </Glass>
          </a>

          <a
            href="#/reading"
            className="module-card module-card--reading"
            data-testid="module-reading"
          >
            <Glass variant="regular" interactive className="module-card-glass">
            <div className="module-top">
              <span className="module-icon">
                <BookOpen size={20} aria-hidden />
              </span>
              <span className="module-kicker">READING</span>
              <span className="module-arrow" aria-hidden>
                <ArrowUpRight size={18} />
              </span>
            </div>
            <h3 className="module-title">阅读</h3>
            <p className="module-desc">
              {nextReading ? (
                <>
                  下一篇：<strong>{nextReading.titleZh}</strong>
                </>
              ) : (
                '三篇阅读都已完成，回看错题解析吧。'
              )}
            </p>
            <div className="module-progress">
              <div className="module-progress-meta">
                <span>已完成</span>
                <strong>
                  {stats.readingCompleted} / {readingPassages.length}
                </strong>
              </div>
              <Progress
                className="progress progress--soft"
                value={stats.readingCompleted}
                max={readingPassages.length}
                aria-label="阅读完成进度"
              />
            </div>
            <span className="module-cta">
              {nextReading ? '去阅读' : '回顾练习'}
              <ArrowRight size={15} aria-hidden />
            </span>
            </Glass>
          </a>

          <a
            href={`#/${outputRoute}`}
            className="module-card module-card--output"
            data-testid="module-output"
          >
            <Glass variant="regular" interactive className="module-card-glass">
            <div className="module-top">
              <span className="module-icon">
                <PenLine size={20} aria-hidden />
              </span>
              <span className="module-kicker">WRITING &amp; TRANSLATION</span>
              <span className="module-arrow" aria-hidden>
                <ArrowUpRight size={18} />
              </span>
            </div>
            <h3 className="module-title">写译</h3>
            <p className="module-desc">{outputHint}</p>
            <div className="module-progress">
              <div className="module-progress-meta">
                <span>已完成</span>
                <strong>
                  {outputDone} / {outputTotal}
                </strong>
              </div>
              <Progress
                className="progress progress--soft"
                value={outputDone}
                max={outputTotal}
                aria-label="写译完成进度"
              />
            </div>
            <span className="module-cta">
              {outputCta}
              <ArrowRight size={15} aria-hidden />
            </span>
            </Glass>
          </a>
        </div>
      </section>
    </div>
  );
}

function Sparkle() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="daily-word-sparkle"
    >
      <path
        d="M12 2.5c.8 5.3 2.7 7.2 8 8-5.3.8-7.2 2.7-8 8-.8-5.3-2.7-7.2-8-8 5.3-.8 7.2-2.7 8-8Z"
        fill="currentColor"
      />
    </svg>
  );
}
