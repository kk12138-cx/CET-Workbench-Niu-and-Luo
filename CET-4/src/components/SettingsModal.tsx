import { useEffect, useState, type FormEvent } from 'react';
import {
  CalendarDays,
  Droplets,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  UserRound,
} from 'lucide-react';
import { Modal } from './Modal';
import { GLASS_LEVEL_OPTIONS, WORD_GOAL_OPTIONS } from '../state/demo';
import { useStudy } from '../state/StudyContext';
import { useToast } from '../state/ToastContext';
import type { GlassLevel } from '../types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

type PendingAction = 'fresh' | 'demo' | null;

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { state, updateSettings, resetProgress } = useStudy();
  const { notify } = useToast();
  const [name, setName] = useState(state.name);
  const [targetDate, setTargetDate] = useState(state.targetDate);
  const [dailyWordGoal, setDailyWordGoal] = useState(state.dailyWordGoal);
  const [glassLevel, setGlassLevel] = useState<GlassLevel>(state.glassLevel);
  const [pending, setPending] = useState<PendingAction>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(state.name);
    setTargetDate(state.targetDate);
    setDailyWordGoal(state.dailyWordGoal);
    setGlassLevel(state.glassLevel);
    setPending(null);
    setError('');
  }, [
    open,
    state.name,
    state.targetDate,
    state.dailyWordGoal,
    state.glassLevel,
  ]);

  // Preview a level the moment it's picked; closing without saving restores
  // the saved one (or the new one, once the form has been saved).
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.dataset.glass = glassLevel;
    return () => {
      root.dataset.glass = state.glassLevel;
    };
  }, [open, glassLevel, state.glassLevel]);

  const activeGlassLevel =
    GLASS_LEVEL_OPTIONS.find((option) => option.value === glassLevel) ??
    GLASS_LEVEL_OPTIONS[0];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('先给自己起个名字吧，方便首页问候。');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      setError('请选择一个有效的目标考试日。');
      return;
    }
    updateSettings({
      name: cleanName,
      targetDate,
      dailyWordGoal,
      glassLevel,
    });
    notify('学习设置已保存。');
    onClose();
  };

  const handleConfirmReset = () => {
    if (pending === 'fresh') {
      resetProgress('fresh');
      notify('学习进度已清空，从今天重新开始。', 'info');
    } else if (pending === 'demo') {
      resetProgress('demo');
      notify('已载入示例学习进度。', 'info');
    }
    setPending(null);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="学习设置"
      eyebrow="PREFERENCES"
      size="lg"
    >
      <form className="settings-form" onSubmit={handleSubmit}>
        <div className="settings-grid">
          <label className="field">
            <span className="field-label">
              <UserRound size={15} aria-hidden />
              怎么称呼你
            </span>
            <input
              className="text-input"
              type="text"
              value={name}
              maxLength={24}
              onChange={(event) => setName(event.target.value)}
              placeholder="例如：Niu & Luo"
              autoComplete="nickname"
              data-testid="settings-name"
            />
            <span className="field-hint">会显示在首页问候和右上角头像旁。</span>
          </label>

          <label className="field">
            <span className="field-label">
              <CalendarDays size={15} aria-hidden />
              目标考试日
            </span>
            <input
              className="text-input"
              type="date"
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
              data-testid="settings-target-date"
            />
            <span className="field-hint">首页倒计时会以这一天为准，可随时调整。</span>
          </label>
        </div>

        <div className="field">
          <span className="field-label" id="word-goal-label">
            <Target size={15} aria-hidden />
            每日词汇目标
          </span>
          <div
            className="segmented"
            role="group"
            aria-labelledby="word-goal-label"
          >
            {WORD_GOAL_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                className={`segmented-btn ${
                  dailyWordGoal === option ? 'is-active' : ''
                }`}
                aria-pressed={dailyWordGoal === option}
                onClick={() => setDailyWordGoal(option)}
              >
                {option} 词
              </button>
            ))}
          </div>
          <span className="field-hint">
            目标会同步到今日清单和侧边栏的词汇进度。
          </span>
        </div>

        <div className="field">
          <span className="field-label" id="glass-level-label">
            <Droplets size={15} aria-hidden />
            玻璃通透度
          </span>
          <div
            className="segmented"
            role="group"
            aria-labelledby="glass-level-label"
            data-testid="glass-level"
          >
            {GLASS_LEVEL_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`segmented-btn ${
                  glassLevel === option.value ? 'is-active' : ''
                }`}
                aria-pressed={glassLevel === option.value}
                onClick={() => setGlassLevel(option.value)}
                data-testid={`glass-level-${option.value}`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <span className="field-hint">
            {activeGlassLevel?.hint}。点选即时预览，保存后记住选择。
          </span>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="settings-data">
          <div className="settings-data-head">
            <div>
              <h3>学习数据</h3>
              <p>
                {state.isDemo
                  ? '当前正在展示示例进度；你可以保留它继续体验，也可以清空后从头开始。'
                  : '学习记录只保存在当前浏览器。清空后将无法恢复。'}
              </p>
            </div>
            {state.isDemo && (
              <span className="settings-demo-badge">
                <Sparkles size={13} aria-hidden />
                示例进度
              </span>
            )}
          </div>

          {pending ? (
            <div className="settings-confirm" role="alert">
              <p>
                {pending === 'fresh'
                  ? '确认清空全部学习进度？词汇掌握、答题记录、草稿和打卡都会归零，但昵称、目标日与每日词量会保留。'
                  : '确认载入示例进度？当前的学习记录、草稿和打卡将被示例数据覆盖。'}
              </p>
              <div className="settings-confirm-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setPending(null)}
                >
                  再想想
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    pending === 'fresh' ? 'btn-danger' : 'btn-primary'
                  }`}
                  onClick={handleConfirmReset}
                  data-testid="confirm-reset"
                >
                  {pending === 'fresh' ? '确认清空' : '确认载入'}
                </button>
              </div>
            </div>
          ) : (
            <div className="settings-data-actions">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setPending('demo')}
              >
                <RotateCcw size={15} aria-hidden />
                载入示例进度
              </button>
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                onClick={() => setPending('fresh')}
                data-testid="reset-progress"
              >
                <Trash2 size={15} aria-hidden />
                清空学习进度
              </button>
            </div>
          )}
        </div>

        <p className="settings-privacy">
          <ShieldCheck size={15} aria-hidden />
          所有记录仅保存在本机浏览器，不会上传到服务器；换设备或清理浏览器数据前请留意。
        </p>

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
          >
            取消
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            data-testid="save-settings"
          >
            保存设置
          </button>
        </div>
      </form>
    </Modal>
  );
}
