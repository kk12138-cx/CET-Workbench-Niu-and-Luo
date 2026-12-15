import {
  CalendarDays,
  ChevronDown,
  Flame,
  Menu,
  Sparkles,
} from 'lucide-react';
import { Glass } from 'glisse';
import { formatTopbarDate, pad2 } from '../lib/date';
import { getInitials } from '../lib/text';
import { useStudy } from '../state/StudyContext';
import type { PageKey } from '../types';

interface TopbarProps {
  page: PageKey;
  onOpenSettings: () => void;
  onOpenSidebar: () => void;
}

const PAGE_LABELS: Record<PageKey, string> = {
  overview: '总览',
  vocabulary: '词汇',
  listening: '听力',
  reading: '阅读',
  writing: '写作',
  translation: '翻译',
  report: '学习报告',
};

export function Topbar({ page, onOpenSettings, onOpenSidebar }: TopbarProps) {
  const { state, now, streak } = useStudy();
  const initials = getInitials(state.name);

  return (
    <Glass className="topbar" variant="regular" role="banner">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn topbar-menu"
          aria-label="打开导航"
          onClick={onOpenSidebar}
          data-testid="open-sidebar"
        >
          <Menu size={21} aria-hidden />
        </button>
        <div className="topbar-crumbs" aria-label="当前位置">
          <span>学习工作台</span>
          <span className="crumb-sep" aria-hidden>
            /
          </span>
          <strong>{PAGE_LABELS[page]}</strong>
        </div>
        <span className="topbar-date">
          <CalendarDays size={15} aria-hidden />
          {formatTopbarDate(now)}
          <span className="topbar-time">
            {pad2(now.getHours())}:{pad2(now.getMinutes())}
          </span>
        </span>
      </div>

      <div className="topbar-right">
        {state.isDemo && (
          <button
            type="button"
            className="demo-chip"
            onClick={onOpenSettings}
            title="当前展示的是示例学习数据，可在学习设置中重置"
            aria-label="当前为示例进度，打开学习设置"
          >
            <Sparkles size={13} aria-hidden />
            <span>示例进度</span>
          </button>
        )}
        <span
          className="streak-chip"
          title={`已连续学习 ${streak} 天`}
          aria-label={`已连续学习 ${streak} 天`}
        >
          <Flame size={15} aria-hidden />
          <span>连续 {streak} 天</span>
        </span>
        <button
          type="button"
          className="profile-btn"
          onClick={onOpenSettings}
          aria-label={`${state.name} 的学习设置`}
          data-testid="profile-button"
        >
          <span className="avatar" aria-hidden>
            {initials}
          </span>
          <span className="profile-copy">
            <strong>{state.name}</strong>
            <small>备考中</small>
          </span>
          <ChevronDown size={15} aria-hidden className="profile-chevron" />
        </button>
      </div>
    </Glass>
  );
}
