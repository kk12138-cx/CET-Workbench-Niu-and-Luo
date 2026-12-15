import { useCallback, useEffect, useState } from 'react';
import { LiquidBackground } from './components/LiquidBackground';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { cancelSpeech } from './lib/speech';
import { useLiquidHover } from './lib/liquidHover';
import { useStudy } from './state/StudyContext';
import { Listening } from './pages/Listening';
import { Overview } from './pages/Overview';
import { Reading } from './pages/Reading';
import { Report } from './pages/Report';
import { Translation } from './pages/Translation';
import { Vocabulary } from './pages/Vocabulary';
import { Writing } from './pages/Writing';
import type { PageKey, Route } from './types';

const PAGES: PageKey[] = [
  'overview',
  'vocabulary',
  'listening',
  'reading',
  'writing',
  'translation',
  'report',
];

const PAGE_TITLES: Record<PageKey, string> = {
  overview: '总览',
  vocabulary: '词汇',
  listening: '听力',
  reading: '阅读',
  writing: '写作',
  translation: '翻译',
  report: '学习报告',
};

function parseHash(): Route {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  const [pagePart, subPart] = raw.split('/');
  const page = PAGES.includes(pagePart as PageKey)
    ? (pagePart as PageKey)
    : 'overview';
  return {
    page,
    sub: subPart ? decodeURIComponent(subPart) : undefined,
  };
}

export default function App() {
  const { state } = useStudy();
  useLiquidHover();
  const [route, setRoute] = useState<Route>(() => parseHash());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    if (!window.location.hash || window.location.hash === '#') {
      window.history.replaceState(null, '', '#/overview');
    }
    const handleHashChange = () => {
      setRoute(parseHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // The glass level is a document-wide setting: every Glisse surface reads
  // its fill from the custom properties under this attribute.
  useEffect(() => {
    document.documentElement.dataset.glass = state.glassLevel;
  }, [state.glassLevel]);

  useEffect(() => {
    cancelSpeech();
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.title = `${PAGE_TITLES[route.page]} · 晨读 CET-4 学习工作台`;
  }, [route.page, route.sub]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  const openSettings = useCallback(() => {
    setSidebarOpen(false);
    setSettingsOpen(true);
  }, []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  const renderPage = () => {
    switch (route.page) {
      case 'vocabulary':
        return <Vocabulary />;
      case 'listening':
        return <Listening sub={route.sub} />;
      case 'reading':
        return <Reading sub={route.sub} />;
      case 'writing':
        return <Writing sub={route.sub} />;
      case 'translation':
        return <Translation sub={route.sub} />;
      case 'report':
        return <Report onOpenSettings={openSettings} />;
      case 'overview':
      default:
        return <Overview onOpenSettings={openSettings} />;
    }
  };

  return (
    <div className="app-shell">
      <LiquidBackground />

      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        跳到主要内容
      </a>

      <Sidebar
        page={route.page}
        open={sidebarOpen}
        onClose={closeSidebar}
        onOpenSettings={openSettings}
      />
      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="关闭导航并返回页面"
          onClick={closeSidebar}
          tabIndex={-1}
        />
      )}

      <div className="app-main">
        <Topbar
          page={route.page}
          onOpenSettings={openSettings}
          onOpenSidebar={openSidebar}
        />
        <main
          className="app-content"
          id="main-content"
          tabIndex={-1}
          key={`${route.page}-${route.sub ?? ''}`}
        >
          {renderPage()}
        </main>
        <footer className="app-footer">
          <span className="footer-brand">
            晨读 <strong>CET-4</strong> 学习工作台
            <small>v1.0</small>
          </span>
          <span className="footer-note">
            Niu &amp; Luo 的学习桌 · 所有进度保存在本机浏览器
          </span>
        </footer>
      </div>

      <SettingsModal open={settingsOpen} onClose={closeSettings} />
    </div>
  );
}
