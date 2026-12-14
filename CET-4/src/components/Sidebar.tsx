import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Headphones,
  Languages,
  LayoutDashboard,
  Library,
  PenLine,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useStudy } from '../state/StudyContext';
import type { PageKey } from '../types';

interface SidebarProps {
  page: PageKey;
  open: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

const NAV_GROUPS: {
  label: string;
  items: { key: PageKey; label: string; icon: typeof LayoutDashboard }[];
}[] = [
  {
    label: '学习',
    items: [
      { key: 'overview', label: '总览', icon: LayoutDashboard },
      { key: 'vocabulary', label: '词汇', icon: Library },
      { key: 'listening', label: '听力', icon: Headphones },
      { key: 'reading', label: '阅读', icon: BookOpen },
    ],
  },
  {
    label: '输出',
    items: [
      { key: 'writing', label: '写作', icon: PenLine },
      { key: 'translation', label: '翻译', icon: Languages },
    ],
  },
  {
    label: '复盘',
    items: [{ key: 'report', label: '学习报告', icon: BarChart3 }],
  },
];

export function Sidebar({ page, open, onClose, onOpenSettings }: SidebarProps) {
  const { state, dailyVocabCount } = useStudy();
  const goal = state.dailyWordGoal;
  const progress = Math.min(100, Math.round((dailyVocabCount / goal) * 100));
  const goalDone = dailyVocabCount >= goal;

  return (
    <aside
      className={`sidebar ${open ? 'is-open' : ''}`}
      aria-label="主导航"
      data-testid="sidebar"
    >
      <div className="side-head">
        <a
          className="brand"
          href="#/overview"
          aria-label="晨读 CET-4 学习工作台首页"
          onClick={onClose}
        >
          <span className="brand-mark" aria-hidden>
            <span className="brand-mark-num">4</span>
            <Sparkles className="brand-spark" size={13} />
          </span>
          <span className="brand-copy">
            <strong>晨读</strong>
            <small>CET-4 学习工作台</small>
          </span>
        </a>
        <button
          type="button"
          className="side-close"
          aria-label="关闭导航"
          onClick={onClose}
        >
          <X size={20} aria-hidden />
        </button>
      </div>

      <p className="side-tagline">
        Small steps, <em>every day.</em>
      </p>

      <nav className="side-nav" aria-label="学习模块">
        {NAV_GROUPS.map((group) => (
          <div className="nav-group" key={group.label}>
            <p className="nav-group-label">{group.label}</p>
            <ul>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = page === item.key;
                return (
                  <li key={item.key}>
                    <a
                      href={`#/${item.key}`}
                      className={`nav-link ${active ? 'is-active' : ''}`}
                      aria-current={active ? 'page' : undefined}
                      onClick={onClose}
                    >
                      <Icon size={18} aria-hidden />
                      <span>{item.label}</span>
                      {active && (
                        <span className="nav-active-mark" aria-hidden />
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="side-bottom">
        <a
          className="side-goal"
          href="#/vocabulary"
          onClick={onClose}
          aria-label={`今日词汇 ${dailyVocabCount} / ${goal}，前往词汇模块`}
        >
          <div className="side-goal-top">
            <div>
              <span className="side-goal-eyebrow">TODAY&apos;S WORDS</span>
              <p className="side-goal-title">今日词汇</p>
            </div>
            <span className="side-goal-count">
              {Math.min(dailyVocabCount, goal)}
              <small> / {goal}</small>
            </span>
          </div>
          <div
            className="side-goal-bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={goal}
            aria-valuenow={Math.min(dailyVocabCount, goal)}
            aria-label="今日词汇目标进度"
          >
            <span style={{ width: `${progress}%` }} />
          </div>
          <p className="side-goal-note">
            {goalDone
              ? '今日词汇目标已完成，去自测巩固一下吧。'
              : `再记 ${goal - dailyVocabCount} 个词，完成今日词汇目标。`}
            <ArrowUpRight size={14} aria-hidden />
          </p>
        </a>

        <p className="side-quote">
          “日拱一卒，功不唐捐。”
          <span>Niu &amp; Luo&apos;s study desk</span>
        </p>

        <button
          type="button"
          className="side-settings"
          onClick={onOpenSettings}
        >
          <Settings size={17} aria-hidden />
          <span>学习设置</span>
          <small>v1.0</small>
        </button>
      </div>
    </aside>
  );
}
