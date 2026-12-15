import { useEffect, useRef, useState } from 'react';
import { Glass } from 'glisse';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Eye,
  EyeOff,
  Headphones,
  Info,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
} from 'lucide-react';
import { PageHeading } from '../components/PageHeading';
import { QuestionList } from '../components/QuestionList';
import { listeningExercises } from '../data/listening';
import {
  cancelSpeech,
  pickEnglishVoice,
  speechSupported,
} from '../lib/speech';
import { DIFFICULTY_CLASS } from '../lib/labels';
import { useStudy } from '../state/StudyContext';
import { useToast } from '../state/ToastContext';
import type { ListeningExercise, ListeningSpeaker } from '../types';

interface ListeningProps {
  sub?: string;
}

const SPEEDS = [
  { value: 0.8, label: '0.8×' },
  { value: 1, label: '1.0×' },
  { value: 1.2, label: '1.2×' },
];

const SPEAKER_LABELS: Record<ListeningSpeaker, string> = {
  Narrator: '旁白',
  Man: '男声',
  Woman: '女声',
};

const CARD_WAVE = [9, 17, 12, 23, 15, 28, 11, 20, 14, 25, 10, 18, 22, 12, 16, 9];
const PLAYER_WAVE = [
  10, 18, 26, 14, 30, 22, 12, 28, 18, 34, 16, 24, 12, 20, 30, 14, 22, 10,
];

export function Listening({ sub }: ListeningProps) {
  const exercise = sub
    ? listeningExercises.find((item) => item.id === sub)
    : undefined;
  if (exercise) return <ListeningPractice key={exercise.id} exercise={exercise} />;
  return <ListeningList />;
}

function ListeningList() {
  const { state } = useStudy();
  const results = listeningExercises
    .map((exercise) => state.listeningResults[exercise.id])
    .filter(Boolean);
  const totalScore = results.reduce((sum, item) => sum + item.score, 0);
  const totalQuestions = results.reduce((sum, item) => sum + item.total, 0);
  const accuracy =
    totalQuestions > 0 ? `${Math.round((totalScore / totalQuestions) * 100)}%` : '—';

  return (
    <div className="page-listening" data-testid="listening-list">
      <PageHeading
        eyebrow="LISTENING LAB"
        title="听力"
        accent="Train your ear."
        description="三篇四级风格原创听力：短篇新闻、长对话与听力篇章。先盲听抓大意，再逐句精听，最后对照原文复盘。"
        actions={
          <div className="head-stats">
            <div className="head-stat">
              <span>已听篇数</span>
              <strong>
                {results.length}
                <small> / {listeningExercises.length}</small>
              </strong>
            </div>
            <div className="head-stat">
              <span>平均正确率</span>
              <strong>{accuracy}</strong>
            </div>
          </div>
        }
      />

      <div className="listening-list">
        {listeningExercises.map((exercise, index) => {
          const result = state.listeningResults[exercise.id];
          return (
            <a
              key={exercise.id}
              href={`#/listening/${exercise.id}`}
              className={`listening-row ${result ? 'is-done' : ''}`}
              data-testid={`listening-card-${exercise.id}`}
            >
              <Glass variant="regular" interactive className="listening-row-glass">
              <span className="listening-index" aria-hidden>
                0{index + 1}
              </span>
              <div className="listening-row-main">
                <div className="listening-row-meta">
                  <span className="listen-type">{exercise.type}</span>
                  <span
                    className={`tag tag--diff-${
                      DIFFICULTY_CLASS[exercise.difficulty]
                    }`}
                  >
                    {exercise.difficulty}
                  </span>
                  <span className="listen-topic">{exercise.topic}</span>
                  {result && (
                    <span className="done-badge">
                      <CheckCircle2 size={14} aria-hidden />
                      已完成
                    </span>
                  )}
                </div>
                <h2 className="listening-title">{exercise.title}</h2>
                <p className="listening-title-zh">{exercise.titleZh}</p>
                <p className="listening-intro">{exercise.intro}</p>
                <div className="listening-row-foot">
                  <span>
                    <Clock3 size={14} aria-hidden />
                    {exercise.duration}
                  </span>
                  <span>
                    <ListChecks size={14} aria-hidden />
                    {exercise.questions.length} 题
                  </span>
                  <span>
                    <Timer size={14} aria-hidden />
                    建议 {exercise.minutes} 分钟
                  </span>
                </div>
              </div>
              <div className="listening-row-side">
                <div className="listen-wave" aria-hidden>
                  {CARD_WAVE.map((height, barIndex) => (
                    <span
                      key={barIndex}
                      style={{ height: `${height}px` }}
                    />
                  ))}
                </div>
                <span className="listen-play" aria-hidden>
                  <ArrowRight size={19} />
                </span>
                <span className="listen-state">
                  {result
                    ? `最佳 ${result.score} / ${result.total}`
                    : '开始精听'}
                  <ArrowRight size={14} aria-hidden />
                </span>
              </div>
              </Glass>
            </a>
          );
        })}
      </div>

      <Glass
        variant="regular"
        className="listen-method"
        role="region"
        aria-labelledby="listen-method-title"
      >
        <div className="listen-method-head">
          <span className="section-kicker section-kicker--light">
            HOW TO LISTEN
          </span>
          <h2 id="listen-method-title">精听三步法</h2>
          <p>别急着看原文。让耳朵先工作，再让眼睛来校对。</p>
        </div>
        <div className="listen-method-steps">
          <div className="listen-step">
            <span className="listen-step-num">01</span>
            <div>
              <strong>盲听抓大意</strong>
              <p>完整播放一遍，不暂停、不看原文，先抓住场景和态度。</p>
            </div>
          </div>
          <div className="listen-step">
            <span className="listen-step-num">02</span>
            <div>
              <strong>逐句抠细节</strong>
              <p>答完后展开原文，点任意一句重听，标出连读和没听出的词。</p>
            </div>
          </div>
          <div className="listen-step">
            <span className="listen-step-num">03</span>
            <div>
              <strong>跟读再复盘</strong>
              <p>调到 0.8× 跟读两遍，让耳朵和嘴巴一起记住这个节奏。</p>
            </div>
          </div>
        </div>
      </Glass>
    </div>
  );
}

function ListeningPractice({ exercise }: { exercise: ListeningExercise }) {
  const { state, completeListening } = useStudy();
  const { notify } = useToast();
  const total = exercise.questions.length;
  const lines = exercise.script;
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    Array.from({ length: total }, () => null),
  );
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [showScript, setShowScript] = useState(() => !speechSupported());
  const [rate, setRate] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeLine, setActiveLine] = useState(-1);
  const [speechError, setSpeechError] = useState('');

  const playingRef = useRef(false);
  const pausedRef = useRef(false);
  const tokenRef = useRef(0);
  const activeLineRef = useRef(-1);
  const rateRef = useRef(1);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const result = state.listeningResults[exercise.id];
  const currentIndex = listeningExercises.findIndex(
    (item) => item.id === exercise.id,
  );
  const nextExercise =
    listeningExercises[(currentIndex + 1) % listeningExercises.length];
  const answeredCount = answers.filter((value) => value !== null).length;
  const allAnswered = answeredCount === total;
  const unanswered = total - answeredCount;
  const speechAvailable = speechSupported();
  const speechNote =
    speechError ||
    (!speechAvailable
      ? '当前浏览器不支持语音朗读，已为你展开原文，可直接阅读完成练习。'
      : '');

  const failSpeech = (code: string) => {
    tokenRef.current += 1;
    cancelSpeech();
    utteranceRef.current = null;
    playingRef.current = false;
    pausedRef.current = false;
    setIsPlaying(false);
    setIsPaused(false);
    setActiveLine(-1);
    activeLineRef.current = -1;
    setSpeechError(
      code === 'unsupported'
        ? '当前浏览器不支持语音朗读，已为你展开原文，可直接阅读完成练习。'
        : '语音暂时无法播放，已为你展开原文，可直接阅读完成练习。',
    );
    setShowScript(true);
  };

  const speakLine = (lineIndex: number, token: number) => {
    if (token !== tokenRef.current) return;
    if (lineIndex >= lines.length) {
      playingRef.current = false;
      pausedRef.current = false;
      setIsPlaying(false);
      setIsPaused(false);
      setActiveLine(-1);
      activeLineRef.current = -1;
      return;
    }
    if (!speechSupported()) {
      failSpeech('unsupported');
      return;
    }
    const line = lines[lineIndex];
    const utterance = new SpeechSynthesisUtterance(line.text);
    const voice = pickEnglishVoice(line.speaker);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'en-US';
    }
    utterance.rate = rateRef.current;
    utterance.pitch =
      line.speaker === 'Woman' ? 1.08 : line.speaker === 'Man' ? 0.9 : 1;
    utterance.onstart = () => {
      if (token !== tokenRef.current) return;
      activeLineRef.current = lineIndex;
      setActiveLine(lineIndex);
    };
    utterance.onend = () => {
      if (token !== tokenRef.current) return;
      if (utteranceRef.current === utterance) utteranceRef.current = null;
      speakLine(lineIndex + 1, token);
    };
    utterance.onerror = (event) => {
      if (token !== tokenRef.current) return;
      const code = event.error || 'unknown';
      if (code === 'interrupted' || code === 'canceled') return;
      failSpeech(code);
    };
    utteranceRef.current = utterance;
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      failSpeech('failed');
    }
  };

  const startPlayback = (fromIndex: number) => {
    if (!speechSupported()) {
      failSpeech('unsupported');
      return;
    }
    if (lines.length === 0) return;
    const safeIndex = Math.min(Math.max(0, fromIndex), lines.length - 1);
    tokenRef.current += 1;
    const token = tokenRef.current;
    cancelSpeech();
    pausedRef.current = false;
    playingRef.current = true;
    setSpeechError('');
    setIsPaused(false);
    setIsPlaying(true);
    setActiveLine(safeIndex);
    activeLineRef.current = safeIndex;
    speakLine(safeIndex, token);
  };

  const pausePlayback = () => {
    tokenRef.current += 1;
    cancelSpeech();
    utteranceRef.current = null;
    playingRef.current = false;
    pausedRef.current = true;
    setIsPlaying(false);
    setIsPaused(true);
  };

  const stopSpeech = () => {
    tokenRef.current += 1;
    cancelSpeech();
    utteranceRef.current = null;
    playingRef.current = false;
    pausedRef.current = false;
    setIsPlaying(false);
    setIsPaused(false);
    setActiveLine(-1);
    activeLineRef.current = -1;
  };

  useEffect(
    () => () => {
      tokenRef.current += 1;
      cancelSpeech();
      utteranceRef.current = null;
    },
    [],
  );

  const togglePlay = () => {
    if (isPlaying) {
      pausePlayback();
      return;
    }
    if (isPaused) {
      startPlayback(activeLineRef.current >= 0 ? activeLineRef.current : 0);
      return;
    }
    startPlayback(0);
  };

  const changeRate = (value: number) => {
    setRate(value);
    rateRef.current = value;
    if (playingRef.current) {
      startPlayback(activeLineRef.current >= 0 ? activeLineRef.current : 0);
    }
  };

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
    const finalScore = exercise.questions.reduce(
      (sum, question, index) =>
        sum + (finalAnswers[index] === question.answer ? 1 : 0),
      0,
    );
    setScore(finalScore);
    setSubmitted(true);
    completeListening(exercise.id, {
      score: finalScore,
      answers: finalAnswers,
    });
    notify(`听力完成 · ${finalScore} / ${total} 题`);
  };

  const handleRetake = () => {
    stopSpeech();
    setSpeechError('');
    setAnswers(Array.from({ length: total }, () => null));
    setSubmitted(false);
    setScore(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resultMessage =
    score === total
      ? '全对！耳朵已经跟上了这个节奏，可以挑战下一篇了。'
      : score >= total - 1
        ? '听得很仔细，对照原文再把没听清的那一句重听两遍。'
        : '别急，展开原文逐句听两遍，答案会自己浮出来。';

  return (
    <div className="page-listening page-listening--practice" data-testid="listening-practice">
      <div className="practice-topbar">
        <a className="back-link" href="#/listening">
          <ArrowLeft size={16} aria-hidden />
          返回听力列表
        </a>
        <div className="practice-topmeta">
          {result && (
            <span className="best-pill">
              <Sparkles size={14} aria-hidden />
              历史最佳 {result.score} / {result.total}
            </span>
          )}
          <span className="type-pill">
            <Headphones size={14} aria-hidden />
            {exercise.type}
          </span>
        </div>
      </div>

      <div className="listen-head">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-mark" aria-hidden />
            LISTENING PRACTICE
          </div>
          <h1 className="listen-title">{exercise.title}</h1>
          <p className="listen-title-zh">
            {exercise.titleZh} · {exercise.topic}
          </p>
        </div>
        <div className="listen-head-tags">
          <span
            className={`tag tag--diff-${DIFFICULTY_CLASS[exercise.difficulty]}`}
          >
            {exercise.difficulty}
          </span>
          <span className="listen-duration">
            <Clock3 size={14} aria-hidden />
            {exercise.duration}
          </span>
        </div>
      </div>

      <Glass
        variant="regular"
        className={`listen-player ${isPlaying ? 'is-playing' : ''} ${
          isPaused ? 'is-paused' : ''
        }`}
        role="region"
        aria-label="听力播放器"
      >
        <div className="listen-player-top">
          <div className="listen-player-info">
            <span className="listen-player-type">{exercise.type}</span>
            <span>
              {exercise.duration} · 共 {lines.length} 句
            </span>
          </div>
          <div className="listen-speed" role="group" aria-label="播放速度">
            {SPEEDS.map((speed) => (
              <button
                key={speed.value}
                type="button"
                className={`speed-btn ${rate === speed.value ? 'is-active' : ''}`}
                aria-pressed={rate === speed.value}
                onClick={() => changeRate(speed.value)}
              >
                {speed.label}
              </button>
            ))}
          </div>
        </div>

        <div className="listen-player-main">
          <button
            type="button"
            className="play-btn"
            onClick={togglePlay}
            aria-label={
              isPlaying ? '暂停播放' : isPaused ? '继续播放' : '播放听力'
            }
            data-testid="listen-play"
          >
            {isPlaying ? (
              <Pause size={26} fill="currentColor" aria-hidden />
            ) : (
              <Play size={26} fill="currentColor" aria-hidden />
            )}
          </button>
          <div className="listen-player-center">
            <div className="listen-wave-big" aria-hidden>
              {PLAYER_WAVE.map((height, barIndex) => (
                <span
                  key={barIndex}
                  style={{
                    height: `${height}px`,
                    animationDelay: `${barIndex * 70}ms`,
                  }}
                />
              ))}
            </div>
            <p className="listen-player-status" aria-live="polite">
              {isPlaying
                ? `正在播放 · 第 ${Math.max(1, activeLine + 1)} / ${lines.length} 句`
                : isPaused
                  ? `已暂停 · 点击继续播放`
                  : speechError || !speechAvailable
                    ? '语音不可用 · 可直接阅读原文'
                    : '点击播放，建议先完整盲听一遍再答题'}
            </p>
          </div>
          <button
            type="button"
            className="player-ghost-btn"
            onClick={() => setShowScript((value) => !value)}
            aria-pressed={showScript}
            data-testid="toggle-script"
          >
            {showScript ? (
              <EyeOff size={16} aria-hidden />
            ) : (
              <Eye size={16} aria-hidden />
            )}
            {showScript ? '隐藏原文' : '显示原文'}
          </button>
        </div>

        <div className="listen-player-foot">
          <span>
            <Headphones size={14} aria-hidden />
            浏览器语音合成 · 建议佩戴耳机
          </span>
          <span>先听，再看原文</span>
        </div>
      </Glass>

      {speechNote && (
        <p className="speech-note" role="status">
          <Info size={15} aria-hidden />
          {speechNote}
        </p>
      )}

      <div className="listen-player-tip">
        <span className="listen-tip-label">听力小策略</span>
        <p>{exercise.tip}</p>
      </div>

      {showScript && (
        <Glass
          variant="regular"
          className="listen-transcript"
          role="region"
          aria-label="听力原文"
        >
          <div className="transcript-head">
            <div>
              <span className="panel-kicker">TRANSCRIPT</span>
              <h2>听力原文</h2>
            </div>
            <span className="transcript-note">
              <Play size={13} aria-hidden />
              点击任一句可单独重听
            </span>
          </div>
          <ol className="script-list">
            {lines.map((line, lineIndex) => (
              <li
                key={lineIndex}
                className={`script-line ${
                  activeLine === lineIndex ? 'is-active' : ''
                }`}
                aria-current={activeLine === lineIndex ? 'true' : undefined}
              >
                <span
                  className={`speaker-badge speaker-badge--${line.speaker.toLowerCase()}`}
                >
                  {SPEAKER_LABELS[line.speaker]}
                </span>
                <p>{line.text}</p>
                <button
                  type="button"
                  className="script-play"
                  aria-label={`从第 ${lineIndex + 1} 句开始播放`}
                  onClick={() => startPlayback(lineIndex)}
                >
                  <Play size={13} fill="currentColor" aria-hidden />
                </button>
              </li>
            ))}
          </ol>
        </Glass>
      )}

      <Glass
        variant="regular"
        className="listen-questions"
        role="region"
        aria-labelledby="listen-questions-title"
      >
        <div className="section-head">
          <div>
            <span className="section-kicker">COMPREHENSION</span>
            <h2 className="section-title" id="listen-questions-title">
              听完再答
            </h2>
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
            data-testid="listening-result"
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
              <span className="panel-kicker">LISTENING RESULT</span>
              <h3>
                答对 {score} / {total} 题
              </h3>
              <p>{resultMessage}</p>
            </div>
          </div>
        )}

        <QuestionList
          questions={exercise.questions}
          answers={answers}
          submitted={submitted}
          onSelect={handleSelect}
          idPrefix="listening"
        />

        {!submitted ? (
          <div className="submit-bar">
            <p className="submit-hint">
              {allAnswered
                ? '全部作答完成，可以提交答案了。'
                : `还有 ${unanswered} 题未作答，再听一遍也许就听到了。`}
            </p>
            <button
              type="button"
              className="btn btn-primary btn-lg btn-block"
              disabled={!allAnswered}
              onClick={handleSubmit}
              data-testid="submit-listening"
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
                data-testid="retake-listening"
              >
                <RotateCcw size={16} aria-hidden />
                再听一遍
              </button>
              <a
                className="btn btn-primary"
                href={`#/listening/${nextExercise.id}`}
                data-testid="next-listening"
              >
                下一篇听力
                <ArrowRight size={16} aria-hidden />
              </a>
            </div>
          </div>
        )}
      </Glass>
    </div>
  );
}
