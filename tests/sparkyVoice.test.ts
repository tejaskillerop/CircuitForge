import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatForSpeech, pickPreferredEnglishVoice } from '@/mentor/voiceFormatter';
import {
  DEFAULT_VOICE_SETTINGS,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  loadVoiceSettings,
  saveVoiceSettings,
  SparkyVoiceController,
  SparkyVoiceEvent,
  SpeechSynthesisLike,
} from '@/mentor/voiceEngine';
import { evaluateProactiveVoice } from '@/mentor/proactiveVoice';
import { MentorCircuitSnapshot } from '@/mentor/mentorHook';

function createMockSynth() {
  const spoken: SpeechSynthesisUtterance[] = [];
  const cancel = vi.fn();
  const speak = vi.fn((u: SpeechSynthesisUtterance) => {
    spoken.push(u);
  });
  const synth: SpeechSynthesisLike = {
    cancel,
    speak,
    getVoices: () =>
      [
        { voiceURI: 'de-robot', name: 'eSpeak German', lang: 'de-DE' },
        { voiceURI: 'en-nat', name: 'Microsoft Aria Natural - English (US)', lang: 'en-US' },
        { voiceURI: 'en-basic', name: 'David Desktop', lang: 'en-US' },
      ] as unknown as SpeechSynthesisVoice[],
  };
  return { synth, spoken, cancel, speak };
}

function makeDangerousLedSnapshot(diagId = 'led_no_res_led1'): MentorCircuitSnapshot {
  return {
    schemaVersion: '1.0',
    capturedAt: '2026-01-01T00:00:00.000Z',
    projectName: 'Danger Test',
    isRunning: true,
    simTimeMs: 50,
    parts: [
      {
        instanceId: 'bat1',
        partId: 'battery',
        name: 'Battery',
        category: 'power',
        x: 0,
        y: 0,
        rotation: 0,
        props: { voltage: 9 },
        powerMw: 900,
        liveReading: '9V',
        pins: [],
      },
      {
        instanceId: 'led1',
        partId: 'led',
        name: 'LED',
        category: 'output',
        x: 100,
        y: 0,
        rotation: 0,
        props: { color: 'red' },
        powerMw: 400,
        liveReading: '90 mA',
        pins: [],
      },
    ],
    wires: [
      {
        id: 'w1',
        from: { partInstanceId: 'bat1', pinId: 'pos' },
        to: { partInstanceId: 'led1', pinId: 'anode' },
        color: '#ff6b3d',
        voltageV: 9,
        currentMa: 90,
      },
    ],
    checker: {
      errorCount: 1,
      warningCount: 0,
      diagnostics: [
        {
          id: diagId,
          severity: 'error',
          title: 'Your LED needs a resistor or it might pop!',
          message: 'Red LED is taking 90 mA directly from 9V.',
          fixHint: 'Add a 330Ω resistor in series.',
          partInstanceIds: ['led1'],
          pinRefs: [{ partInstanceId: 'led1', pinId: 'anode' }],
          wireIds: ['w1'],
        },
      ],
    },
    arduino: {
      hasUno: false,
      code: '',
      compiledOk: true,
      compileMessage: null,
      baudRate: 9600,
      serialOutput: '',
      serialLines: [],
    },
  };
}

describe('Sparky Voice & Accessibility', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('formats values naturally into friendly spoken English without reading code or markdown', () => {
    const raw =
      '**Live Check:** Your LED runs at `21.08 mA` on `3.3 V` with a `220 Ω` resistor.\n```cpp\ndigitalWrite(13, HIGH);\n```';
    const spoken = formatForSpeech(raw, 3);
    expect(spoken).toContain('about twenty one milliamps');
    expect(spoken).toContain('three point three volts');
    expect(spoken).toContain('two hundred twenty ohms');
    expect(spoken).toContain('I put the code in the editor for you.');
    expect(spoken).not.toContain('digitalWrite');
    expect(spoken).not.toContain('**');
    expect(spoken).not.toContain('`');

    const best = pickPreferredEnglishVoice([
      { voiceURI: 'de-robot', name: 'eSpeak German', lang: 'de-DE' },
      { voiceURI: 'en-basic', name: 'David', lang: 'en-US' },
      { voiceURI: 'en-nat', name: 'Microsoft Aria Natural', lang: 'en-US' },
    ]);
    expect(best?.voiceURI).toBe('en-nat');
  });

  it('stops speech immediately when muted or Esc is pressed, and persists settings cleanly', () => {
    const store = new Map<string, string>();
    const prevStorage = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
    });

    try {
      const { synth, speak, cancel } = createMockSynth();
      const ctrl = new SparkyVoiceController(synth);
      ctrl.resetForTests();

      const events: SparkyVoiceEvent[] = [];
      ctrl.subscribeEvents((ev) => events.push(ev));

      expect(ctrl.getSettings().quietMode).toBe(DEFAULT_VOICE_SETTINGS.quietMode);
      expect(ctrl.speak('Your LED runs safely at 21 mA.', { category: 'reply' })).toBe(true);
      expect(speak).toHaveBeenCalledTimes(1);
      expect(ctrl.isSpeaking()).toBe(true);
      expect(ctrl.getCurrentCaption()).toContain('twenty one milliamps');

      // Muting cancels speech immediately and emits speaking-stopped
      ctrl.setMuted(true);
      expect(cancel).toHaveBeenCalled();
      expect(ctrl.isSpeaking()).toBe(false);
      expect(events.some((e) => e.type === 'speaking-stopped' && e.reason === 'muted')).toBe(true);

      // Cannot speak while muted
      expect(ctrl.speak('Still muted check.')).toBe(false);
      expect(speak).toHaveBeenCalledTimes(1);

      // Unmute and test Esc stop
      ctrl.setMuted(false);
      expect(ctrl.speak('Ready again.')).toBe(true);
      expect(ctrl.isSpeaking()).toBe(true);
      ctrl.stopSpeaking('esc');
      expect(ctrl.isSpeaking()).toBe(false);
      expect(events.some((e) => e.type === 'speaking-stopped' && e.reason === 'esc')).toBe(true);

      // Persists voice settings cleanly
      saveVoiceSettings({ ...ctrl.getSettings(), quietMode: 'chatty', rate: 1.15 });
      const reloaded = loadVoiceSettings();
      expect(reloaded.quietMode).toBe('chatty');
      expect(reloaded.rate).toBe(1.15);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: prevStorage,
      });
    }
  });

  it('never repeats the same proactive warning twice and respects Quiet Mode levels', () => {
    const { synth, speak } = createMockSynth();
    const ctrl = new SparkyVoiceController(synth);
    ctrl.resetForTests();

    const events: SparkyVoiceEvent[] = [];
    ctrl.subscribeEvents((ev) => events.push(ev));

    const snap = makeDangerousLedSnapshot('led_no_res_led1');

    // Default Important only: speaks the critical warning once
    expect(evaluateProactiveVoice(snap, ctrl)).toBe(true);
    expect(speak).toHaveBeenCalledTimes(1);
    expect(events.some((e) => e.type === 'warning')).toBe(true);

    // Finish utterance cleanly, then re-evaluate exact same hazard -> never repeats!
    speak.mock.calls[0][0].onend?.(new Event('end') as unknown as SpeechSynthesisEvent);
    expect(evaluateProactiveVoice(snap, ctrl)).toBe(false);
    expect(speak).toHaveBeenCalledTimes(1);

    // Off Quiet Mode blocks even a new proactive warning
    ctrl.setQuietMode('off');
    expect(evaluateProactiveVoice(makeDangerousLedSnapshot('led_no_res_led2'), ctrl)).toBe(false);
    expect(speak).toHaveBeenCalledTimes(1);
  });

  it('blocks any new speech while mic is open and stops active speech when mic opens', () => {
    const { synth, speak, cancel } = createMockSynth();
    const ctrl = new SparkyVoiceController(synth);
    ctrl.resetForTests();

    expect(ctrl.speak('Explaining your resistor value.')).toBe(true);
    expect(ctrl.isSpeaking()).toBe(true);

    // Opening mic stops active speech immediately
    ctrl.setMicOpen(true);
    expect(cancel).toHaveBeenCalled();
    expect(ctrl.isSpeaking()).toBe(false);

    // Direct AND proactive speech are both blocked while mic is open
    expect(ctrl.speak('Should not talk while mic open.')).toBe(false);
    expect(evaluateProactiveVoice(makeDangerousLedSnapshot('led_no_res_mic_test'), ctrl)).toBe(false);
    expect(speak).toHaveBeenCalledTimes(1);

    // Closing mic restores speaking capability
    ctrl.setMicOpen(false);
    expect(ctrl.speak('Mic is closed now.')).toBe(true);
    expect(speak).toHaveBeenCalledTimes(2);
  });

  it('works safely without crashing when browser speechSynthesis and SpeechRecognition are unsupported', () => {
    // In Node / unsupported browser environments both APIs are absent
    expect(isSpeechSynthesisSupported()).toBe(false);
    expect(isSpeechRecognitionSupported()).toBe(false);

    const ctrl = new SparkyVoiceController(null);
    ctrl.resetForTests();

    expect(ctrl.getAvailableVoices()).toEqual([]);
    // Speak updates accessible caption safely without throwing when speechSynthesis is absent
    expect(ctrl.speak('Your LED draws 14 mA cleanly.')).toBe(false);
    expect(ctrl.getCurrentCaption()).toContain('fourteen milliamps');
    expect(
      ctrl.startListening({
        onTranscript: () => {},
      })
    ).toBe(false);
    expect(() => ctrl.stopSpeaking('esc')).not.toThrow();
  });
});
