import {
  BookMarked,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  Flame,
  Headphones,
  Languages,
  Library,
  Lock,
  PenLine,
  Settings,
  Sparkles,
  Sprout,
  type LucideIcon,
} from 'lucide-react';
import { Glass, Progress } from 'glisse';
import { PageHeading } from '../components/PageHeading';
import { WeeklyChart } from '../components/WeeklyChart';
import { listeningExercises } from '../data/listening';
import { readingPassages } from '../data/reading';
import { translationPrompts, writingPrompts } from '../data/writing';
import { vocabulary } from '../data/vocabulary';
import { formatActivityTime } from '../lib/date';
import { percentage } from '../lib/text';
import { useStudy } from '../state/StudyContext';
import { useToast } from '../state/ToastContext';
import type { ModuleKey } from '../types';

interface ReportProps {
  onOpenSettings: () => void;
}

type Tone = 'orange' | 'green' | 'gold' | 'blue' | 'rose';

interface Achievement {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  icon: LucideIcon;
  tone: Tone;
}

const MODULE_ICONS: Record<ModuleKey, LucideIcon> = {
  vocab: Library,
  listening: Headphones,
  reading: BookOpen,
  writing: PenLine,
  translation: Languages,
  quiz: Sparkles,
};

export function Report({ onOpenSettings }: ReportProps) {
  const { state, stats, weekly, weekTotal, streak, todayKey } = useStudy();
  const { notify } = useToast();

  const writingAndTranslationDone =
    stats.writingCompleted + stats.translationCompleted;

  const achievements: Achievement[] = [
    {
      id: 'first-step',
      title: '初来乍到',
      description: '完成第一次学习记录',
      progress: state.activity.length > 0 ? 1 : 0,
      target: 1,
      icon: Sprout,
      tone: 'green',
    },
    {
      id: 'streak-3',
      title: '三日节奏',
      description: '连续打卡 3 天',
      progress: Math.min(streak, 3),
      target: 3,
      icon: Flame,
      tone: 'orange',
    },
    {
      id: 'streak-7',
      title: '全勤一周',
      description: '连续打卡 7 天',
      progress: Math.min(streak, 7),
      target: 7,
      icon: CalendarDays,
      tone: 'gold',
    },
    {
      id: 'words-10',
      title: '词汇新芽',
      description: '掌握 10 个四级单词',
      progress: Math.min(stats.masteredCount, 10),
      target: 10,
      icon: BookMarked,
      tone: 'green',
    },
    {
      id: 'words-40',
      title: '词汇达人',
      description: '掌握 40 个四级单词',
      progress: Math.min(stats.masteredCount, 40),
      target: 40,
      icon: Library,
      tone: 'orange',
    },
    {
      id: 'listening-1',
      title: '听力耳感',
      description: '完成 1 篇精听练习',
      progress: Math.min(stats.listeningCompleted, 1),
      target: 1,
      icon: Headphones,
      tone: 'blue',
    },
    {
      id: 'reading-2',
      title: '阅读猎手',
      description: '完成 2 篇阅读练习',
      progress: Math.min(stats.readingCompleted, 2),
      target: 2,
      icon: BookOpen,
      tone: 'gold',
    },
    {
      id: 'output-1',
      title: '写译起步',
      description: '完成 1 篇写作或翻译',
      progress: Math.min(writingAndTranslationDone, 1),
      target: 1,
      icon: PenLine,
      tone: 'rose',
    },
  ];
  const unlockedCount = achievements.filter(
    (item) => item.progress >= item.target,
  ).length;

  const skills: {
    key: string;
    label: string;
    percent: number;
    detail: string;
    tone: Tone;
    icon: LucideIcon;
  }[] = [
    {
      key: 'vocab',
      label: '词汇',
      percent: percentage(stats.masteredCount, vocabulary.length),
      detail: `已掌握 ${stats.masteredCount} · 学习中 ${stats.learningCount} · 未学 ${
        vocabulary.length - stats.masteredCount - stats.learningCount
      }`,
      tone: 'orange',
      icon: Library,
    },
    {
      key: 'listening',
      label: '听力',
      percent: percentage(stats.listeningCompleted, listeningExercises.length),
      detail: `已完成 ${stats.listeningCompleted} / ${listeningExercises.length} 篇`,
      tone: 'green',
      icon: Headphones,
    },
    {
      key: 'reading',
      label: '阅读',
      percent: percentage(stats.readingCompleted, readingPassages.length),
      detail: `已完成 ${stats.readingCompleted} / ${readingPassages.length} 篇`,
      tone: 'gold',
      icon: BookOpen,
    },
    {
      key: 'writing',
      label: '写作',
      percent: percentage(stats.writingCompleted, writingPrompts.length),
      detail: `已完成 ${stats.writingCompleted} / ${writingPrompts.length} 篇`,
      tone: 'blue',
      icon: PenLine,
    },
    {
      key: 'translation',
      label: '翻译',
      percent: percentage(
        stats.translationCompleted,
        translationPrompts.length,
      ),
      detail: `已完成 ${stats.translationCompleted} / ${translationPrompts.length} 段`,
      tone: 'rose',
      icon: Languages,
    },
  ];

  const recentActivity = [...state.activity]
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    )
    .slice(0, 7);

  const activeDaysThisWeek = weekly.filter((day) => day.minutes > 0).length;
  const weeklyInsight =
    weekTotal === 0
      ? '最近 7 天还没有学习记录，从今天开始刚刚好。'
      : streak >= 7
        ? '最近 7 天每天都留下了学习记录，节奏很稳，继续保持。'
        : `最近 7 天有 ${activeDaysThisWeek} 天在学习，按自己的节奏往前走就好。`;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cet4-study-backup-${todayKey}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify('学习记录已导出为 JSON 文件。');
  };

  return (
    <div className="page-report" data-testid="report-page">
      <PageHeading
        eyebrow="PROGRESS"
        title="学习报告"
        accent="Look how far you've come."
        description="把每一次背词、精听和作答，都变成看得见的积累。这里没有一夜速成，只有一步一步走过的痕迹。"
        actions={
          <div className="head-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleExport}
              data-testid="export-data"
            >
              <Download size={15} aria-hidden />
              导出记录
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onOpenSettings}
            >
              <Settings size={15} aria-hidden />
              学习设置
            </button>
          </div>
        }
      />

      {state.isDemo && (
        <div className="demo-banner" role="note">
          <span className="demo-banner-icon" aria-hidden>
            <Sparkles size={16} />
          </span>
          <p>
            你现在看到的是<strong>示例学习数据</strong>，用来展示完整的学习轨迹。可以保留它继续体验，也可以在设置里清空，记录属于你自己的进度。
          </p>
          <button
            type="button"
            className="text-link"
            onClick={onOpenSettings}
          >
            管理数据
          </button>
        </div>
      )}

      <section className="report-metrics" aria-label="学习数据总览">
        <Glass variant="regular" className="metric-card metric-card--dark">
          <span className="metric-icon" aria-hidden>
            <Clock3 size={19} />
          </span>
          <span className="metric-label">累计学习</span>
          <div className="metric-value">
            {stats.totalMinutes}
            <small>分钟</small>
          </div>
          <p className="metric-note">今天已专注 {stats.todayMinutes} 分钟</p>
        </Glass>
        <Glass variant="regular" className="metric-card">
          <span className="metric-icon metric-icon--orange" aria-hidden>
            <BookMarked size={19} />
          </span>
          <span className="metric-label">已掌握词汇</span>
          <div className="metric-value">
            {stats.masteredCount}
            <small>/ {vocabulary.length} 词</small>
          </div>
          <p className="metric-note">还有 {stats.learningCount} 个词在复习队列</p>
        </Glass>
        <Glass variant="regular" className="metric-card">
          <span className="metric-icon metric-icon--green" aria-hidden>
            <CheckCircle2 size={19} />
          </span>
          <span className="metric-label">完成练习</span>
          <div className="metric-value">
            {stats.completedCount}
            <small>项</small>
          </div>
          <p className="metric-note">
            听力 {stats.listeningCompleted} · 阅读 {stats.readingCompleted} · 写译{' '}
            {writingAndTranslationDone}
          </p>
        </Glass>
        <Glass variant="regular" className="metric-card">
          <span className="metric-icon metric-icon--gold" aria-hidden>
            <Flame size={19} />
          </span>
          <span className="metric-label">连续打卡</span>
          <div className="metric-value">
            {streak}
            <small>天</small>
          </div>
          <p className="metric-note">近 7 天累计学习 {weekTotal} 分钟</p>
        </Glass>
      </section>

      <div className="report-two-col">
        <Glass
          variant="regular"
          className="panel report-chart-card"
          role="region"
          aria-labelledby="report-week-title"
        >
          <div className="panel-head">
            <div>
              <span className="panel-kicker">WEEKLY RHYTHM</span>
              <h2 className="panel-title" id="report-week-title">
                近 7 天节奏
              </h2>
            </div>
            <span className="panel-note">含今天在内 7 天</span>
          </div>
          <WeeklyChart days={weekly} total={weekTotal} />
          <p className="weekly-insight">
            <Sparkles size={14} aria-hidden />
            {weeklyInsight}
          </p>
        </Glass>

        <Glass
          variant="regular"
          className="panel report-skills-card"
          role="region"
          aria-labelledby="report-skills-title"
        >
          <div className="panel-head">
            <div>
              <span className="panel-kicker">SKILL MAP</span>
              <h2 className="panel-title" id="report-skills-title">
                模块进度
              </h2>
            </div>
            <span className="overall-chip">整体 {stats.overallPercent}%</span>
          </div>
          <div className="skill-list">
            {skills.map((skill) => {
              const Icon = skill.icon;
              return (
                <div className="skill-row" key={skill.key}>
                  <div className="skill-top">
                    <span className="skill-label">
                      <span
                        className={`skill-icon skill-icon--${skill.tone}`}
                        aria-hidden
                      >
                        <Icon size={15} />
                      </span>
                      {skill.label}
                    </span>
                    <strong>{skill.percent}%</strong>
                  </div>
                  <Progress
                    className={`progress skill-progress skill-progress--${skill.tone}`}
                    value={skill.percent}
                    max={100}
                    aria-label={`${skill.label}进度`}
                  />
                  <small className="skill-detail">{skill.detail}</small>
                </div>
              );
            })}
          </div>
          <p className="skill-note">
            整体进度按「已掌握词汇 + 已完成练习」占全部学习任务的比例计算。
          </p>
        </Glass>
      </div>

      <div className="report-two-col report-two-col--bottom">
        <Glass
          variant="regular"
          className="panel report-achievements"
          role="region"
          aria-labelledby="report-achievements-title"
        >
          <div className="panel-head">
            <div>
              <span className="panel-kicker">MILESTONES</span>
              <h2 className="panel-title" id="report-achievements-title">
                成就徽章
              </h2>
            </div>
            <span className="panel-note">
              {unlockedCount} / {achievements.length} 已点亮
            </span>
          </div>
          <div className="badge-grid">
            {achievements.map((item) => {
              const Icon = item.icon;
              const unlocked = item.progress >= item.target;
              return (
                <div
                  key={item.id}
                  className={`badge-card ${unlocked ? 'is-unlocked' : 'is-locked'}`}
                  data-testid={`badge-${item.id}`}
                >
                  <span
                    className={`badge-icon badge-icon--${item.tone}`}
                    aria-hidden
                  >
                    <Icon size={19} />
                    {!unlocked && (
                      <span className="badge-lock">
                        <Lock size={9} />
                      </span>
                    )}
                  </span>
                  <div className="badge-copy">
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                    <span className="badge-progress">
                      {unlocked
                        ? '已点亮'
                        : `${item.progress} / ${item.target}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Glass>

        <Glass
          variant="regular"
          className="panel report-timeline"
          role="region"
          aria-labelledby="report-timeline-title"
        >
          <div className="panel-head">
            <div>
              <span className="panel-kicker">RECENT ACTIVITY</span>
              <h2 className="panel-title" id="report-timeline-title">
                学习足迹
              </h2>
            </div>
            <span className="panel-note">最近 {recentActivity.length} 条</span>
          </div>
          {recentActivity.length === 0 ? (
            <div className="timeline-empty">
              <span className="empty-icon" aria-hidden>
                <Clock3 size={22} />
              </span>
              <h3>还没有学习记录</h3>
              <p>从背下第一个单词，或听完第一篇听力开始，这里就会留下你的足迹。</p>
              <a className="btn btn-primary btn-sm" href="#/overview">
                回到今日清单
              </a>
            </div>
          ) : (
            <ol className="timeline-list" data-testid="timeline">
              {recentActivity.map((entry) => {
                const Icon = MODULE_ICONS[entry.module];
                return (
                  <li className="timeline-item" key={entry.id}>
                    <span
                      className={`timeline-icon timeline-icon--${entry.module}`}
                      aria-hidden
                    >
                      <Icon size={16} />
                    </span>
                    <div className="timeline-copy">
                      <div className="timeline-row">
                        <strong>{entry.title}</strong>
                        <span className="timeline-time">
                          {formatActivityTime(entry.timestamp, todayKey)}
                        </span>
                      </div>
                      <p>
                        {entry.detail} · {entry.minutes} 分钟
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Glass>
      </div>
    </div>
  );
}
