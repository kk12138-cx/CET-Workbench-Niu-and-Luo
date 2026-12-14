import type { ListeningSpeaker } from '../types';

type VoiceGender = 'female' | 'male' | 'any';

const FEMALE_HINTS = [
  'aria',
  'jenny',
  'zira',
  'samantha',
  'victoria',
  'karen',
  'moira',
  'tessa',
  'michelle',
  'google us english',
  'female',
];

const MALE_HINTS = [
  'guy',
  'david',
  'mark',
  'ryan',
  'george',
  'daniel',
  'alex',
  'fred',
  'google uk english male',
  'male',
];

let currentUtterance: SpeechSynthesisUtterance | null = null;

export function speechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function getEnglishVoices(): SpeechSynthesisVoice[] {
  if (!speechSupported()) return [];
  try {
    return window.speechSynthesis
      .getVoices()
      .filter(
        (voice) =>
          /^en([-_]|$)/i.test(voice.lang) || /english/i.test(voice.name),
      )
      .sort((a, b) => {
        const aUs = /^en[-_]US/i.test(a.lang) ? 0 : 1;
        const bUs = /^en[-_]US/i.test(b.lang) ? 0 : 1;
        return aUs - bUs;
      });
  } catch {
    return [];
  }
}

function genderOf(speaker: ListeningSpeaker | undefined): VoiceGender {
  if (speaker === 'Woman') return 'female';
  if (speaker === 'Man') return 'male';
  return 'any';
}

export function pickEnglishVoice(
  speaker?: ListeningSpeaker,
): SpeechSynthesisVoice | undefined {
  const voices = getEnglishVoices();
  if (voices.length === 0) return undefined;
  const gender = genderOf(speaker);
  const nameOf = (voice: SpeechSynthesisVoice) => voice.name.toLowerCase();

  const matchesFemale = (voice: SpeechSynthesisVoice) =>
    FEMALE_HINTS.some((hint) => nameOf(voice).includes(hint));
  const matchesMale = (voice: SpeechSynthesisVoice) =>
    !/female/i.test(nameOf(voice)) &&
    MALE_HINTS.some((hint) => nameOf(voice).includes(hint));

  if (gender === 'female') {
    return (
      voices.find(matchesFemale) ??
      voices.find((voice) => !matchesMale(voice)) ??
      voices[0]
    );
  }
  if (gender === 'male') {
    return (
      voices.find(matchesMale) ??
      voices.find((voice) => !matchesFemale(voice)) ??
      voices[0]
    );
  }
  return (
    voices.find(matchesFemale) ??
    voices.find((voice) => /en[-_]US/i.test(voice.lang)) ??
    voices[0]
  );
}

export function cancelSpeech(): void {
  if (!speechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Some embedded browsers expose the API but throw on cancel.
  }
  currentUtterance = null;
}

interface SpeakOnceOptions {
  rate?: number;
  pitch?: number;
  speaker?: ListeningSpeaker;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (code: string) => void;
}

/**
 * Speak a single phrase. Returns false when the browser cannot synthesize
 * speech at all, so callers can reveal a readable fallback.
 */
export function speakOnce(text: string, options: SpeakOnceOptions = {}): boolean {
  if (!speechSupported()) {
    options.onError?.('unsupported');
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickEnglishVoice(options.speaker);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'en-US';
    }
    utterance.rate = options.rate ?? 0.9;
    utterance.pitch = options.pitch ?? 1;
    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => {
      if (currentUtterance === utterance) currentUtterance = null;
      options.onEnd?.();
    };
    utterance.onerror = (event) => {
      if (currentUtterance === utterance) currentUtterance = null;
      const code = event.error || 'unknown';
      if (code === 'interrupted' || code === 'canceled') return;
      options.onError?.(code);
    };
    currentUtterance = utterance;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options.onError?.('failed');
    return false;
  }
}
