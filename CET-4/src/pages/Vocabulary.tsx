import { useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  Library,
  RotateCcw,
  RotateCw,
  Search,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Glass } from 'glisse';
import { AudioButton } from '../components/AudioButton';
import { PageHeading } from '../components/PageHeading';
import { QuizPanel } from '../components/QuizPanel';
import { vocabulary } from '../data/vocabulary';
import { TAG_CLASS, wordStatusLabel } from '../lib/labels';
import { useStudy } from '../state/StudyContext';
import type { WordStatus, WordTag } from '../types';

type Tab = 'cards' | 'list' | 'quiz';
type StatusFilter = 'all' | 'unseen' | 'learning' | 'mastered';
type TagFilter = 'all' | WordTag;

const PAGE_SIZE = 12;

const TABS: { key: Tab; label: string; icon: LucideIcon }[] = [
  { key: 'cards', label: '闪卡学习', icon: Layers },
  { key: 'list', label: '词库', icon: Library },
  { key: 'quiz', label: '自测', icon: Sparkles },
];

const TAG_FILTERS: TagFilter[] = ['all', '高频', '核心', '进阶', '易混'];

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'unseen', label: '未学' },
  { key: 'learning', label: '学习中' },
  { key: 'mastered', label: '已掌握' },
];

export function Vocabulary() {
  const { state, stats, dailyVocabCount, assessWord } = useStudy();
  const [tab, setTab] = useState<Tab>('cards');
  const [index, setIndex] = useState(() => {
    const first = vocabulary.findIndex(
      (word) => state.wordProgress[word.id] !== 'mastered',
    );
    return first >= 0 ? first : 0;
  });
  const [flipped, setFlipped] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [tagFilter, setTagFilter] = useState<TagFilter>('all');
  const [page, setPage] = useState(1);

  const currentWord = vocabulary[index] ?? vocabulary[0];
  const currentStatus = state.wordProgress[currentWord.id];
  const masteredCount = stats.masteredCount;
  const learningCount = stats.learningCount;
  const unseenCount = vocabulary.length - masteredCount - learningCount;

  const statusCounts: Record<StatusFilter, number> = {
    all: vocabulary.length,
    unseen: unseenCount,
    learning: learningCount,
    mastered: masteredCount,
  };

  const query = search.trim().toLowerCase();
  const filteredWords = vocabulary.filter((word) => {
    const status = state.wordProgress[word.id];
    if (statusFilter === 'unseen' && status) return false;
    if (statusFilter === 'learning' && status !== 'learning') return false;
    if (statusFilter === 'mastered' && status !== 'mastered') return false;
    if (tagFilter !== 'all' && word.tag !== tagFilter) return false;
    if (
      query &&
      !word.word.toLowerCase().includes(query) &&
      !word.meaning.toLowerCase().includes(query) &&
      !word.example.toLowerCase().includes(query)
    ) {
      return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredWords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageWords = filteredWords.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
  const hasFilters = Boolean(query) || statusFilter !== 'all' || tagFilter !== 'all';

  const toggleFlip = (event?: MouseEvent<HTMLButtonElement>) => {
    event?.stopPropagation();
    setFlipped((value) => !value);
  };

  const goToWord = (nextIndex: number) => {
    setIndex(((nextIndex % vocabulary.length) + vocabulary.length) % vocabulary.length);
    setFlipped(false);
  };

  const goNextUnmastered = (overrides?: {
    id: string;
    status: WordStatus;
  }) => {
    const progress = overrides
      ? { ...state.wordProgress, [overrides.id]: overrides.status }
      : state.wordProgress;
    for (let step = 1; step < vocabulary.length; step += 1) {
      const candidate = (index + step) % vocabulary.length;
      if (progress[vocabulary[candidate].id] !== 'mastered') {
        goToWord(candidate);
        return;
      }
    }
    goToWord(index + 1);
  };

  const handleAssess = (status: WordStatus) => {
    const word = currentWord;
    assessWord(word.id, status);
    goNextUnmastered({ id: word.id, status });
  };

  const openCard = (wordId: string) => {
    const targetIndex = vocabulary.findIndex((word) => word.id === wordId);
    if (targetIndex >= 0) goToWord(targetIndex);
    setTab('cards');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setTagFilter('all');
    setPage(1);
  };

  return (
    <div className="page-vocab" data-testid="vocabulary-page">
      <PageHeading
        eyebrow="VOCABULARY"
        title="词汇"
        accent="Words, made yours."
        description="80 个四级核心词，按高频、核心、进阶、易混分级。用闪卡、词库和自测三种方式反复见面，不追求一次背完，只求每次都比上次更熟一点。"
        actions={
          <div className="head-stats">
            <div className="head-stat">
              <span>今日词汇</span>
              <strong>
                {dailyVocabCount}
                <small> / {state.dailyWordGoal}</small>
              </strong>
            </div>
            <div className="head-stat">
              <span>已掌握</span>
              <strong>
                {masteredCount}
                <small> / {vocabulary.length}</small>
              </strong>
            </div>
          </div>
        }
      />

      <div className="vocab-tabs">
        <div className="tab-bar" role="group" aria-label="词汇学习方式">
          {TABS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className={`tab-btn ${tab === item.key ? 'is-active' : ''}`}
                aria-pressed={tab === item.key}
                onClick={() => setTab(item.key)}
                data-testid={`vocab-tab-${item.key}`}
              >
                <Icon size={16} aria-hidden />
                {item.label}
              </button>
            );
          })}
        </div>
        <span className="vocab-tabs-note">
          <span className="vocab-tabs-dot" aria-hidden />
          未学 {unseenCount} · 学习中 {learningCount} · 已掌握 {masteredCount}
        </span>
      </div>

      {tab === 'cards' && (
        <Glass
          variant="regular"
          className="vocab-panel vocab-panel--cards"
          role="region"
          aria-label="闪卡学习"
          data-testid="flash-panel"
        >
          <div className="flash-toolbar">
            <div className="flash-nav">
              <button
                type="button"
                className="icon-btn icon-btn--soft"
                aria-label="上一个单词"
                onClick={() => goToWord(index - 1)}
              >
                <ChevronLeft size={18} aria-hidden />
              </button>
              <span className="flash-position">
                第 <strong>{index + 1}</strong> / {vocabulary.length} 词
              </span>
              <button
                type="button"
                className="icon-btn icon-btn--soft"
                aria-label="下一个单词"
                onClick={() => goNextUnmastered()}
                data-testid="next-word"
              >
                <ChevronRight size={18} aria-hidden />
              </button>
            </div>
            <div className="flash-meta">
              <span
                className={`status-pill status-pill--${
                  currentStatus ?? 'unseen'
                }`}
              >
                {wordStatusLabel(currentStatus)}
              </span>
              <span className="flash-tip">点击卡片，或按「查看释义」翻面</span>
            </div>
          </div>

          <div className={`flash-stage ${flipped ? 'is-flipped' : ''}`}>
            <div
              className={`flashcard ${flipped ? 'is-flipped' : ''}`}
              onClick={() => setFlipped((value) => !value)}
              data-testid="flashcard"
            >
              <div
                className="flash-face flash-face--front"
                data-testid="flash-front"
                aria-hidden={flipped}
                inert={flipped ? true : undefined}
              >
                <div className="flash-face-top">
                  <span className={`tag tag--${TAG_CLASS[currentWord.tag]}`}>
                    {currentWord.tag}
                  </span>
                  <span className="flash-face-index">
                    v{String(index + 1).padStart(3, '0')}
                  </span>
                </div>
                <div className="flash-front-center">
                  <h2 className="flash-word" data-testid="flash-word">
                    {currentWord.word}
                  </h2>
                  <div className="flash-word-meta">
                    <span className="phonetic">{currentWord.phonetic}</span>
                    <span className="word-pos">{currentWord.partOfSpeech}</span>
                    <AudioButton
                      text={currentWord.word}
                      label={`朗读 ${currentWord.word}`}
                      variant="light"
                    />
                  </div>
                  <p className="flash-hint">
                    先在心里回想它的意思，再翻开卡片核对。
                  </p>
                </div>
                <div className="flash-face-bottom">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm flash-flip-btn"
                    onClick={toggleFlip}
                    data-testid="flip-card"
                  >
                    <RotateCw size={15} aria-hidden />
                    查看释义
                  </button>
                </div>
              </div>

              <div
                className="flash-face flash-face--back"
                data-testid="flash-back"
                aria-hidden={!flipped}
                inert={!flipped ? true : undefined}
              >
                <div className="flash-face-top">
                  <span className={`tag tag--${TAG_CLASS[currentWord.tag]}`}>
                    {currentWord.tag}
                  </span>
                  <span className="flash-face-index">
                    {currentWord.word}
                  </span>
                </div>
                <div className="flash-back-body">
                  <div className="flash-meaning-row">
                    <p className="flash-meaning" data-testid="flash-meaning">
                      <span className="word-pos">{currentWord.partOfSpeech}</span>
                      {currentWord.meaning}
                    </p>
                    <AudioButton
                      text={currentWord.word}
                      label={`朗读 ${currentWord.word}`}
                      variant="light"
                    />
                  </div>
                  <div className="flash-example">
                    <p className="flash-example-en">{currentWord.example}</p>
                    <p className="flash-example-zh">{currentWord.exampleZh}</p>
                  </div>
                  <div className="flash-notes">
                    <div>
                      <span className="flash-note-label">常用搭配</span>
                      <div className="chip-row">
                        {currentWord.collocations.map((item) => (
                          <span className="soft-chip" key={item}>
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="flash-note-label">近义表达</span>
                      <div className="chip-row">
                        {currentWord.synonyms.map((item) => (
                          <span className="soft-chip" key={item}>
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flash-face-bottom">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm flash-flip-btn"
                    onClick={toggleFlip}
                    data-testid="flip-back"
                  >
                    <RotateCw size={15} aria-hidden />
                    翻回正面
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flash-actions">
            {flipped ? (
              <>
                <button
                  type="button"
                  className="assess-btn assess-btn--again"
                  onClick={() => handleAssess('learning')}
                  data-testid="assess-again"
                >
                  <span className="assess-icon" aria-hidden>
                    <RotateCcw size={18} />
                  </span>
                  <span>
                    <strong>再记一次</strong>
                    <small>加入复习队列</small>
                  </span>
                </button>
                <button
                  type="button"
                  className="assess-btn assess-btn--known"
                  onClick={() => handleAssess('mastered')}
                  data-testid="assess-known"
                >
                  <span className="assess-icon" aria-hidden>
                    <Check size={18} />
                  </span>
                  <span>
                    <strong>认识了</strong>
                    <small>收入掌握词库</small>
                  </span>
                </button>
              </>
            ) : (
              <div className="flash-wait">
                <span>
                  先翻开看看释义，再决定它去「复习队列」还是「掌握词库」。
                </span>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => goNextUnmastered()}
                  data-testid="skip-word"
                >
                  跳过这个词
                  <ArrowRight size={15} aria-hidden />
                </button>
              </div>
            )}
          </div>
        </Glass>
      )}

      {tab === 'list' && (
        <Glass
          variant="regular"
          className="vocab-panel vocab-panel--list"
          role="region"
          aria-label="词库列表"
          data-testid="list-panel"
        >
          <div className="list-toolbar">
            <div className="search-field">
              <Search size={17} aria-hidden />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="搜索单词、释义或例句…"
                aria-label="搜索单词、释义或例句"
                data-testid="vocab-search"
              />
              {search && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="清空搜索"
                  onClick={() => {
                    setSearch('');
                    setPage(1);
                  }}
                >
                  <X size={14} aria-hidden />
                </button>
              )}
            </div>
            <div className="list-filters">
              <div
                className="filter-group"
                role="group"
                aria-label="按掌握状态筛选"
              >
                {STATUS_FILTERS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`filter-chip ${
                      statusFilter === item.key ? 'is-active' : ''
                    }`}
                    aria-pressed={statusFilter === item.key}
                    onClick={() => {
                      setStatusFilter(item.key);
                      setPage(1);
                    }}
                    data-testid={`filter-${item.key}`}
                  >
                    {item.label}
                    <span>{statusCounts[item.key]}</span>
                  </button>
                ))}
              </div>
              <label className="tag-select">
                <span className="sr-only">按标签筛选</span>
                <select
                  value={tagFilter}
                  onChange={(event) => {
                    setTagFilter(event.target.value as TagFilter);
                    setPage(1);
                  }}
                  aria-label="按标签筛选"
                  data-testid="tag-filter"
                >
                  {TAG_FILTERS.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag === 'all' ? '全部标签' : `${tag}词`}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="word-list-meta">
            <span>
              共 <strong>{filteredWords.length}</strong> 个词
              {hasFilters ? '（已筛选）' : ''}
            </span>
            {hasFilters && (
              <button type="button" className="text-link" onClick={resetFilters}>
                清除筛选
              </button>
            )}
          </div>

          {filteredWords.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden>
                <Search size={24} />
              </span>
              <h3>没有找到匹配的单词</h3>
              <p>换一个关键词，或者清除筛选条件再看看。</p>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={resetFilters}
              >
                清除筛选
              </button>
            </div>
          ) : (
            <>
              <div className="word-list-head" aria-hidden>
                <span>单词</span>
                <span>释义</span>
                <span>标签</span>
                <span>状态</span>
                <span>操作</span>
              </div>
              <ul className="word-list">
                {pageWords.map((word) => {
                  const status = state.wordProgress[word.id];
                  return (
                    <li
                      className="word-row"
                      key={word.id}
                      data-testid={`word-row-${word.id}`}
                    >
                      <div className="word-cell word-cell--word">
                        <div className="word-main">
                          <strong>{word.word}</strong>
                          <AudioButton
                            text={word.word}
                            label={`朗读 ${word.word}`}
                            variant="bare"
                            size={15}
                          />
                        </div>
                        <span className="word-phonetic">{word.phonetic}</span>
                      </div>
                      <div className="word-cell word-cell--meaning">
                        <span className="word-pos">{word.partOfSpeech}</span>
                        {word.meaning}
                      </div>
                      <div className="word-cell word-cell--tag">
                        <span className={`tag tag--${TAG_CLASS[word.tag]}`}>
                          {word.tag}
                        </span>
                      </div>
                      <div className="word-cell word-cell--status">
                        <span
                          className={`status-pill status-pill--${
                            status ?? 'unseen'
                          }`}
                        >
                          {wordStatusLabel(status)}
                        </span>
                      </div>
                      <div className="word-cell word-cell--action">
                        <button
                          type="button"
                          className="row-action"
                          onClick={() => openCard(word.id)}
                          data-testid={`review-${word.id}`}
                        >
                          闪卡复习
                          <ArrowUpRight size={14} aria-hidden />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="list-pagination">
                <span>
                  {filteredWords.length === 0
                    ? '0'
                    : `${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(
                        safePage * PAGE_SIZE,
                        filteredWords.length,
                      )}`}{' '}
                  / {filteredWords.length} 个词 · 第 {safePage} / {totalPages} 页
                </span>
                <div className="pagination-buttons">
                  <button
                    type="button"
                    className="icon-btn icon-btn--soft"
                    aria-label="上一页"
                    disabled={safePage <= 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                    data-testid="list-prev"
                  >
                    <ChevronLeft size={18} aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--soft"
                    aria-label="下一页"
                    disabled={safePage >= totalPages}
                    onClick={() =>
                      setPage((value) => Math.min(totalPages, value + 1))
                    }
                    data-testid="list-next"
                  >
                    <ChevronRight size={18} aria-hidden />
                  </button>
                </div>
              </div>
            </>
          )}
        </Glass>
      )}

      {tab === 'quiz' && (
        <Glass
          variant="regular"
          className="vocab-panel vocab-panel--quiz"
          role="region"
          aria-label="词汇自测"
          data-testid="quiz-panel"
        >
          <QuizPanel
            words={vocabulary}
            onExit={() => {
              setTab('cards');
              setFlipped(false);
            }}
          />
        </Glass>
      )}
    </div>
  );
}
