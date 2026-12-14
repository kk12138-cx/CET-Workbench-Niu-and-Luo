import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Volume2 } from 'lucide-react';
import { cancelSpeech, speechSupported, speakOnce } from '../lib/speech';
import { useToast } from '../state/ToastContext';

interface AudioButtonProps {
  text: string;
  label?: string;
  className?: string;
  variant?: 'light' | 'dark' | 'bare';
  size?: number;
}

export function AudioButton({
  text,
  label,
  className = '',
  variant = 'light',
  size = 18,
}: AudioButtonProps) {
  const { notify } = useToast();
  const [speaking, setSpeaking] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelSpeech();
    };
  }, []);

  // If the card moves to another word while the old word is still playing,
  // stop the old audio and reset the button so the first click plays the new
  // word instead of only cancelling the previous one.
  useEffect(() => {
    setSpeaking(false);
    cancelSpeech();
  }, [text]);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    event.preventDefault();
    if (speaking) {
      cancelSpeech();
      setSpeaking(false);
      return;
    }
    if (!speechSupported()) {
      notify('当前浏览器不支持语音朗读，可以借助音标和例句来记忆。', 'info');
      return;
    }
    const started = speakOnce(text, {
      rate: 0.86,
      speaker: 'Woman',
      onStart: () => {
        if (mountedRef.current) setSpeaking(true);
      },
      onEnd: () => {
        if (mountedRef.current) setSpeaking(false);
      },
      onError: (code) => {
        if (!mountedRef.current) return;
        setSpeaking(false);
        if (code !== 'interrupted' && code !== 'canceled') {
          notify('语音暂时无法播放，请检查系统语音设置。', 'error');
        }
      },
    });
    if (!started) setSpeaking(false);
  };

  return (
    <button
      type="button"
      className={`audio-btn audio-btn--${variant} ${
        speaking ? 'is-speaking' : ''
      } ${className}`.trim()}
      aria-label={label ?? `朗读 ${text}`}
      title={label ?? '朗读'}
      onClick={handleClick}
      data-testid="audio-button"
    >
      <Volume2 size={size} aria-hidden />
    </button>
  );
}
