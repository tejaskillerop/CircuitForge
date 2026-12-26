import { formatForSpeech, pickPreferredEnglishVoice } from './voiceFormatter';

export type SparkyQuietMode = 'off' | 'important' | 'chatty';

export interface SparkyVoiceSettings {
  muted: boolean;
  quietMode: SparkyQuietMode;
  voiceURI: string;
  rate: number;
  autoSendAfterPause: boolean;
  captionsEnabled: boolean;
}

export type SparkyVoiceEventType =
  | 'speaking-started'
  | 'speaking-stopped'
  | 'warning'
  | 'cheer'
  | 'listening-started'
  | 'listening-stopped';

export interface SparkyVoiceEvent {
  type: SparkyVoiceEventType;
  text?: string;
  id?: string;
  category?: 'reply' | 'proactive-warning' | 'proactive-cheer' | 'builder';
  reason?: 'ended' | 'muted' | 'esc' | 'mic-opened' | 'interrupted';
  timestamp: number;
}

export type SparkyVoiceListener = (event: SparkyVoiceEvent) => void;

export interface SpeechRecognitionResultEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

export interface SpeechRecognitionInstanceLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionResultEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

export interface SpeechSynthesisLike {
  speaking?: boolean;
  cancel: () => void;
  speak: (utterance: SpeechSynthesisUtterance) => void;
  getVoices: () => SpeechSynthesisVoice[];
  addEventListener?: (type: string, cb: () => void) => void;
  removeEventListener?: (type: string, cb: () => void) => void;
}

export const VOICE_SETTINGS_STORAGE_KEY = 'circuitforge.sparky.voice.v1';

export const DEFAULT_VOICE_SETTINGS: SparkyVoiceSettings = {
  muted: false,
  quietMode: 'important',
  voiceURI: '',
  rate: 1.0,
  autoSendAfterPause: false,
  captionsEnabled: true,
};

export function loadVoiceSettings(): SparkyVoiceSettings {
  try {
    const raw = localStorage.getItem(VOICE_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VOICE_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<SparkyVoiceSettings>;
    const quietMode: SparkyQuietMode =
      parsed.quietMode === 'off' || parsed.quietMode === 'important' || parsed.quietMode === 'chatty'
        ? parsed.quietMode
        : 'important';
    const rate =
      typeof parsed.rate === 'number' && Number.isFinite(parsed.rate)
        ? Math.min(1.6, Math.max(0.65, parsed.rate))
        : 1.0;

    return {
      muted: Boolean(parsed.muted),
      quietMode,
      voiceURI: typeof parsed.voiceURI === 'string' ? parsed.voiceURI : '',
      rate,
      autoSendAfterPause: Boolean(parsed.autoSendAfterPause),
      captionsEnabled: parsed.captionsEnabled !== false,
    };
  } catch {
    return { ...DEFAULT_VOICE_SETTINGS };
  }
}

export function saveVoiceSettings(settings: SparkyVoiceSettings): void {
  try {
    localStorage.setItem(VOICE_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / restricted environment errors
  }
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.speechSynthesis?.speak === 'function'
  );
}

export function getSpeechRecognitionCtor():
  | (new () => SpeechRecognitionInstanceLike)
  | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export interface SpeakOptions {
  category?: SparkyVoiceEvent['category'];
  remarkKey?: string;
  maxSentences?: number;
  alreadyFormatted?: boolean;
  /** If true, clears any current utterance immediately before speaking */
  interrupt?: boolean;
}

export class SparkyVoiceController {
  private settings: SparkyVoiceSettings = loadVoiceSettings();
  private listeners = new Set<SparkyVoiceListener>();
  private stateListeners = new Set<() => void>();
  private spokenRemarks = new Set<string>();
  private isSpeakingNow = false;
  private isMicOpenNow = false;
  private currentCaptionText = '';
  private activeRecognition: SpeechRecognitionInstanceLike | null = null;
  private synthOverride: SpeechSynthesisLike | null = null;

  constructor(synth?: SpeechSynthesisLike | null) {
    if (synth !== undefined) {
      this.synthOverride = synth;
    }
  }

  private getSynth(): SpeechSynthesisLike | null {
    if (this.synthOverride !== null) return this.synthOverride;
    if (!isSpeechSynthesisSupported()) return null;
    return window.speechSynthesis;
  }

  setSpeechSynthesisForTests(synth: SpeechSynthesisLike | null): void {
    this.synthOverride = synth;
  }

  resetForTests(): void {
    this.stopSpeaking('interrupted');
    this.spokenRemarks.clear();
    this.isMicOpenNow = false;
    this.isSpeakingNow = false;
    this.currentCaptionText = '';
    this.settings = { ...DEFAULT_VOICE_SETTINGS };
    this.notifyState();
  }

  getSettings(): SparkyVoiceSettings {
    return { ...this.settings };
  }

  updateSettings(patch: Partial<SparkyVoiceSettings>): SparkyVoiceSettings {
    const prevMuted = this.settings.muted;
    this.settings = { ...this.settings, ...patch };
    saveVoiceSettings(this.settings);
    if (!prevMuted && this.settings.muted) {
      this.stopSpeaking('muted');
    } else {
      this.notifyState();
    }
    return this.getSettings();
  }

  setMuted(muted: boolean): void {
    this.updateSettings({ muted });
  }

  setQuietMode(quietMode: SparkyQuietMode): void {
    this.updateSettings({ quietMode });
  }

  isSpeaking(): boolean {
    return this.isSpeakingNow;
  }

  isMicOpen(): boolean {
    return this.isMicOpenNow;
  }

  getCurrentCaption(): string {
    return this.currentCaptionText;
  }

  hasSpokenRemark(remarkKey: string): boolean {
    return this.spokenRemarks.has(remarkKey);
  }

  getAvailableVoices(): SpeechSynthesisVoice[] {
    const synth = this.getSynth();
    if (!synth) return [];
    try {
      const all = synth.getVoices();
      const englishFirst = all.filter((v) => v.lang.toLowerCase().startsWith('en'));
      return englishFirst.length > 0 ? englishFirst : all;
    } catch {
      return [];
    }
  }

  subscribeEvents(listener: SparkyVoiceListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  subscribeState(listener: () => void): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  private emit(event: SparkyVoiceEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  private notifyState(): void {
    for (const listener of this.stateListeners) {
      try {
        listener();
      } catch {
        // Ignore state subscriber errors
      }
    }
  }

  setMicOpen(open: boolean): void {
    if (this.isMicOpenNow === open) return;
    this.isMicOpenNow = open;
    if (open) {
      // Never speak while user is talking or mic is open
      this.stopSpeaking('mic-opened');
      this.emit({ type: 'listening-started', timestamp: Date.now() });
    } else {
      this.emit({ type: 'listening-stopped', timestamp: Date.now() });
    }
    this.notifyState();
  }

  stopSpeaking(reason: SparkyVoiceEvent['reason'] = 'esc'): void {
    const synth = this.getSynth();
    if (synth) {
      try {
        synth.cancel();
      } catch {
        // Ignore browser synthesis cancel errors
      }
    }
    const wasSpeaking = this.isSpeakingNow;
    this.isSpeakingNow = false;
    this.currentCaptionText = '';
    if (wasSpeaking || reason === 'muted' || reason === 'esc' || reason === 'mic-opened') {
      this.emit({
        type: 'speaking-stopped',
        reason,
        timestamp: Date.now(),
      });
    }
    this.notifyState();
  }

  /**
   * Speaks formatted friendly text via browser speechSynthesis while enforcing mute,
   * open-mic blocking, remark deduplication, captions, and event hooks.
   */
  speak(rawText: string, options: SpeakOptions = {}): boolean {
    if (this.isMicOpenNow) {
      return false;
    }

    if (options.remarkKey) {
      if (this.spokenRemarks.has(options.remarkKey)) {
        return false;
      }
      this.spokenRemarks.add(options.remarkKey);
    }

    const spokenText = options.alreadyFormatted
      ? rawText.trim()
      : formatForSpeech(rawText, options.maxSentences ?? 3);

    if (!spokenText) return false;

    const category = options.category ?? 'reply';

    // Always emit proactive warning/cheer hooks & update caption if captions enabled cleanly
    if (category === 'proactive-warning') {
      this.emit({
        type: 'warning',
        id: options.remarkKey,
        text: spokenText,
        timestamp: Date.now(),
      });
    } else if (category === 'proactive-cheer') {
      this.emit({
        type: 'cheer',
        id: options.remarkKey,
        text: spokenText,
        timestamp: Date.now(),
      });
    }

    if (this.settings.muted) {
      // Captions can still reflect what Sparky would say if enabled, without audio
      if (this.settings.captionsEnabled) {
        this.currentCaptionText = spokenText;
        this.notifyState();
      }
      return false;
    }

    const synth = this.getSynth();
    this.currentCaptionText = this.settings.captionsEnabled ? spokenText : '';

    if (!synth) {
      this.notifyState();
      return false;
    }

    if (options.interrupt !== false) {
      try {
        synth.cancel();
      } catch {
        // Ignore cancel failure
      }
    }

    try {
      const UtteranceCtor =
        typeof SpeechSynthesisUtterance !== 'undefined'
          ? SpeechSynthesisUtterance
          : (class FallbackUtterance {
              text: string;
              rate = 1;
              lang = 'en-US';
              voice: SpeechSynthesisVoice | null = null;
              onstart: (() => void) | null = null;
              onend: (() => void) | null = null;
              onerror: (() => void) | null = null;
              constructor(t: string) {
                this.text = t;
              }
            } as unknown as typeof SpeechSynthesisUtterance);

      const utter = new UtteranceCtor(spokenText);
      utter.rate = this.settings.rate;
      utter.lang = 'en-US';

      const voices = this.getAvailableVoices();
      const chosen =
        (this.settings.voiceURI &&
          voices.find((v) => v.voiceURI === this.settings.voiceURI)) ||
        pickPreferredEnglishVoice(voices);
      if (chosen) {
        utter.voice = chosen;
        utter.lang = chosen.lang;
      }

      this.isSpeakingNow = true;
      this.emit({
        type: 'speaking-started',
        text: spokenText,
        category,
        timestamp: Date.now(),
      });
      this.notifyState();

      utter.onend = () => {
        this.isSpeakingNow = false;
        this.emit({
          type: 'speaking-stopped',
          reason: 'ended',
          timestamp: Date.now(),
        });
        this.notifyState();
      };
      utter.onerror = () => {
        this.isSpeakingNow = false;
        this.emit({
          type: 'speaking-stopped',
          reason: 'ended',
          timestamp: Date.now(),
        });
        this.notifyState();
      };

      synth.speak(utter);
      return true;
    } catch {
      this.isSpeakingNow = false;
      this.notifyState();
      return false;
    }
  }

  /**
   * Queues a short streamed sentence right away without canceling already-playing call speech.
   */
  speakQueuedSentence(sentence: string): boolean {
    return this.speak(sentence, {
      category: 'reply',
      maxSentences: 1,
      interrupt: false,
    });
  }

  /**
   * Respects Quiet Mode ('off' | 'important' | 'chatty') for spontaneous commentary.
   */
  speakProactive(
    remarkKey: string,
    sentence: string,
    level: 'important' | 'chatty',
    kind: 'warning' | 'cheer'
  ): boolean {
    if (this.isMicOpenNow) return false;
    if (this.settings.quietMode === 'off') return false;
    if (this.settings.quietMode === 'important' && level !== 'important') return false;
    if (this.isSpeakingNow) return false;

    return this.speak(sentence, {
      category: kind === 'warning' ? 'proactive-warning' : 'proactive-cheer',
      remarkKey,
      maxSentences: 1,
      interrupt: false,
    });
  }

  startListening(handlers: {
    onTranscript: (text: string, isFinal: boolean) => void;
    onEnded?: () => void;
    onError?: () => void;
  }): boolean {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return false;

    this.stopListening();
    this.setMicOpen(true);

    try {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      let finalBuffer = '';
      rec.onresult = (ev: SpeechRecognitionResultEventLike) => {
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const item = ev.results[i];
          const chunk = item[0]?.transcript ?? '';
          if (item.isFinal) {
            finalBuffer += (finalBuffer ? ' ' : '') + chunk.trim();
          } else {
            interim += chunk;
          }
        }
        const combined = [finalBuffer, interim.trim()].filter(Boolean).join(' ').trim();
        handlers.onTranscript(combined, interim.trim().length === 0 && finalBuffer.length > 0);
      };

      rec.onerror = () => {
        this.setMicOpen(false);
        this.activeRecognition = null;
        handlers.onError?.();
      };

      rec.onend = () => {
        this.setMicOpen(false);
        this.activeRecognition = null;
        handlers.onEnded?.();
      };

      this.activeRecognition = rec;
      rec.start();
      return true;
    } catch {
      this.setMicOpen(false);
      this.activeRecognition = null;
      return false;
    }
  }

  stopListening(): void {
    if (this.activeRecognition) {
      try {
        this.activeRecognition.stop();
      } catch {
        // Ignore stop errors
      }
      this.activeRecognition = null;
    }
    if (this.isMicOpenNow) {
      this.setMicOpen(false);
    }
  }
}

export const sparkyVoice = new SparkyVoiceController();

declare global {
  interface Window {
    __CIRCUITFORGE_SPARKY_VOICE__?: Readonly<{
      subscribe: (listener: SparkyVoiceListener) => () => void;
      getSettings: () => SparkyVoiceSettings;
      stopSpeaking: () => void;
    }>;
  }
}

if (typeof window !== 'undefined') {
  window.__CIRCUITFORGE_SPARKY_VOICE__ = Object.freeze({
    subscribe: (listener: SparkyVoiceListener) => sparkyVoice.subscribeEvents(listener),
    getSettings: () => sparkyVoice.getSettings(),
    stopSpeaking: () => sparkyVoice.stopSpeaking('esc'),
  });
}
