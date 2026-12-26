import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/parts';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { useUiStore } from '@/state/useUiStore';
import {
  isPointInsideSparkyHitbox,
  SPARKY_SIZE_PX,
  useSparkyLiveStore,
} from '@/state/useSparkyLiveStore';
import {
  SparkyVoiceController,
  SpeechRecognitionInstanceLike,
  SpeechRecognitionResultEventLike,
  SpeechSynthesisLike,
} from '@/mentor/voiceEngine';
import { extractCompleteSentences, sparkyLiveCall } from '@/mentor/liveCallManager';
import { buildQuickFixForDiagnostic } from '@/mentor/fixActions';
import { getCircuitMentorSnapshot } from '@/mentor/mentorHook';
import {
  generateBugHuntQuestion,
  generateCurrentGuessQuestion,
  generateResistorQuizQuestion,
} from '@/mentor/sparkyGames';
import { MentorLLMProvider } from '@/mentor/aiProvider';
import { sparkyVoice } from '@/mentor/voiceEngine';
import { SparkyCharacterLayer } from '@/components/sparky/SparkyCharacterLayer';
import { Sparky2DLite } from '@/components/sparky/Sparky2DLite';
import {
  ALL_SPARKY_FACES,
  MOOD_TO_FACE,
  resolveSparkyFace,
  SparkyFaceSvg,
} from '@/components/sparky/sparkyFaces';
import type { SparkyMood } from '@/state/useSparkyLiveStore';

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
        { voiceURI: 'en-aria', name: 'Microsoft Aria Natural', lang: 'en-US' },
      ] as unknown as SpeechSynthesisVoice[],
  };
  return { synth, spoken, cancel, speak };
}

function createFakeRecognition(): {
  Ctor: new () => SpeechRecognitionInstanceLike;
  instances: SpeechRecognitionInstanceLike[];
} {
  const instances: SpeechRecognitionInstanceLike[] = [];
  class FakeRecognition implements SpeechRecognitionInstanceLike {
    continuous = false;
    interimResults = false;
    lang = 'en-US';
    onresult: ((ev: SpeechRecognitionResultEventLike) => void) | null = null;
    onerror: (() => void) | null = null;
    onend: (() => void) | null = null;
    start = vi.fn();
    stop = vi.fn(() => {
      this.onend?.();
    });
    abort = vi.fn();
    constructor() {
      instances.push(this);
    }
  }
  return { Ctor: FakeRecognition, instances };
}

describe('Sparky Live — 3D Mascot, Hands-Free Call, Lite Fallback, Games & Atomic Fixes', () => {
  beforeEach(() => {
    sparkyLiveCall.resetForTests();
    useSparkyLiveStore.getState().resetCallSession();
    useSparkyLiveStore.getState().setVisible(true);
    useSparkyLiveStore.getState().setMenuOpen(false);
    useSparkyLiveStore.getState().startGame(null);
    useUiStore.getState().setLiteMode('auto');
    useUiStore.getState().setAutoLiteActive(false);

    useCircuitStore.getState().loadProject(
      {
        version: 1,
        projectName: 'Sparky Live Test Circuit',
        backdrop: 'sunset-clouds',
        savedAt: '2026-01-01T00:00:00.000Z',
        arduinoCode: 'void setup() {}\nvoid loop() {}',
        parts: [],
        wires: [],
      },
      true
    );
    useSimulationStore.getState().recompute();
  });

  afterEach(() => {
    sparkyLiveCall.resetForTests();
  });

  it('muting stops speech at once (both standalone controller and during a live call)', async () => {
    const { synth, cancel } = createMockSynth();
    const voice = new SparkyVoiceController(synth);
    voice.updateSettings({ muted: false });

    const didSpeak = voice.speak('Your red LED is drawing 21 milliamps cleanly.');
    expect(didSpeak).toBe(true);
    expect(voice.isSpeaking()).toBe(true);

    const events: string[] = [];
    const unsub = voice.subscribeEvents((ev) => {
      events.push(`${ev.type}:${ev.reason ?? ''}`);
    });

    voice.setMuted(true);

    expect(cancel).toHaveBeenCalled();
    expect(voice.isSpeaking()).toBe(false);
    expect(events).toContain('speaking-stopped:muted');
    unsub();

    // Verify inside live call stream as well
    const fakeRec = createFakeRecognition();
    const fakeProvider: MentorLLMProvider = {
      id: 'hosted',
      name: 'Mock Sparky Cloud',
      isConfigured: () => true,
      generateReply: async ({ onChunk }) => {
        onChunk?.('Your LED has 9 volts across it. Please add a resistor.');
        return {
          text: 'Your LED has 9 volts across it. Please add a resistor.',
          source: 'hosted',
        };
      },
    };
    const callVoice = new SparkyVoiceController(synth);
    callVoice.updateSettings({ muted: false });

    sparkyLiveCall.configureForTests({
      recognitionCtor: fakeRec.Ctor,
      voice: callVoice,
      createProvider: () => fakeProvider,
    });

    expect(sparkyLiveCall.startCall()).toBe(true);
    await sparkyLiveCall.submitTurn('Check my LED');
    expect(callVoice.isSpeaking()).toBe(true);

    callVoice.setMuted(true);
    expect(callVoice.isSpeaking()).toBe(false);
  });

  it('character never captures clicks outside its own circular body hitbox', () => {
    const cx = 400;
    const cy = 300;

    for (const size of ['sm', 'md', 'lg'] as const) {
      const sizePx = SPARKY_SIZE_PX[size];
      // Inside body center -> captured
      expect(isPointInsideSparkyHitbox(cx, cy, cx, cy, size)).toBe(true);
      // Square bounding-box diagonal corner (0.45 * sizePx away on X & Y -> r ≈ 0.636 * sizePx > 0.44 * sizePx) -> MUST pass through!
      const cornerOffset = sizePx * 0.45;
      expect(
        isPointInsideSparkyHitbox(cx + cornerOffset, cy + cornerOffset, cx, cy, size)
      ).toBe(false);
      // Far outside -> pass through
      expect(isPointInsideSparkyHitbox(cx + 150, cy, cx, cy, size)).toBe(false);
    }

    // Rendered overlay must keep pointer-events-none on wrapper and confine pointer-events-auto strictly to rounded hitbox
    useUiStore.getState().setLiteMode('on');
    const html = renderToStaticMarkup(React.createElement(SparkyCharacterLayer));
    expect(html).toContain('data-testid="sparky-live-layer"');
    expect(html).toContain('pointer-events-none');
    expect(html).toContain('data-testid="sparky-hitbox"');
    expect(html).toContain('border-radius:9999px');
  });

  it('Lite fallback turns on when frame rate drops (autoLiteActive) or when enabled manually', () => {
    // Frame rate drop triggers autoLiteActive in App watchdog and renders 2D Lite vector mascot
    useUiStore.getState().setLiteMode('auto');
    useUiStore.getState().setAutoLiteActive(true);

    const autoLiteHtml = renderToStaticMarkup(React.createElement(SparkyCharacterLayer));
    expect(autoLiteHtml).toContain('data-testid="sparky-2d-lite"');

    // Manual override also activates Lite vector mascot
    useUiStore.getState().setAutoLiteActive(false);
    useUiStore.getState().setLiteMode('on');

    const manualLiteHtml = renderToStaticMarkup(React.createElement(SparkyCharacterLayer));
    expect(manualLiteHtml).toContain('data-testid="sparky-2d-lite"');
  });

  it('app keeps working gracefully when browser speech recognition is unsupported', async () => {
    const { synth } = createMockSynth();
    const voice = new SparkyVoiceController(synth);
    voice.updateSettings({ muted: true });

    const mockProvider: MentorLLMProvider = {
      id: 'hosted',
      name: 'Mock Cloud Fallback',
      isConfigured: () => true,
      generateReply: async () => ({
        text: 'You have 0 parts right now. Try placing a battery and an LED!',
        source: 'hosted',
      }),
    };

    sparkyLiveCall.configureForTests({
      recognitionCtor: null,
      voice,
      createProvider: () => mockProvider,
    });

    const ok = sparkyLiveCall.startCall();
    expect(ok).toBe(false);
    expect(useSparkyLiveStore.getState().callState).toBe('unsupported');
    expect(useSparkyLiveStore.getState().callError).toMatch(/Chrome or Edge Web Speech API/i);

    // Typed turn during fallback call HUD still works cleanly
    await sparkyLiveCall.submitTurn('What should I build first?');
    expect(useSparkyLiveStore.getState().callReplyText).toContain('battery');
  });

  it('smart checker quick fixes apply as a single atomic undo step', () => {
    const store = useCircuitStore.getState();
    const batId = store.addPart('battery', 100, 100)!;
    const ledId = store.addPart('led', 260, 100)!;
    const gndId = store.addPart('ground', 100, 260)!;

    store.addWire({ partInstanceId: batId, pinId: 'pos' }, { partInstanceId: ledId, pinId: 'anode' }, '#f97316');
    store.addWire({ partInstanceId: ledId, pinId: 'cathode' }, { partInstanceId: batId, pinId: 'neg' }, '#38bdf8');
    store.addWire({ partInstanceId: batId, pinId: 'neg' }, { partInstanceId: gndId, pinId: 'gnd' }, '#14b8a6');

    useSimulationStore.getState().recompute();

    const diags = useSimulationStore.getState().diagnostics;
    const ledDiag = diags.find((d) => d.id.startsWith('led_no_res_'));
    expect(ledDiag).toBeDefined();

    const snap = getCircuitMentorSnapshot();
    const fix = buildQuickFixForDiagnostic(ledDiag!, snap);
    expect(fix).not.toBeNull();

    const partsBefore = useCircuitStore.getState().parts.length;
    const wiresBefore = useCircuitStore.getState().wires.length;
    const pastBefore = useCircuitStore.getState().past.length;

    // Ask-first flow: propose then confirm
    useSparkyLiveStore.getState().proposeFix(ledDiag!, fix!, {
      partInstanceIds: [ledId],
      pinRefs: [{ partInstanceId: ledId, pinId: 'anode' }],
    });
    expect(useSparkyLiveStore.getState().pendingFix).not.toBeNull();

    const applied = useSparkyLiveStore.getState().confirmPendingFix();
    expect(applied).toBe(true);

    // Fix inserted a protective resistor and grew undo history by EXACTLY 1 step
    expect(useCircuitStore.getState().parts.length).toBe(partsBefore + 1);
    expect(useCircuitStore.getState().past.length).toBe(pastBefore + 1);

    // Pressing Undo ONCE restores exact pre-fix parts and wires
    useCircuitStore.getState().undo();
    expect(useCircuitStore.getState().parts.length).toBe(partsBefore);
    expect(useCircuitStore.getState().wires.length).toBe(wiresBefore);
  });

  it('extracts streamed sentences cleanly and generates valid Sparky mini-game rounds', () => {
    const partial = 'Your LED gets 21 mA. Try using a 470';
    const first = extractCompleteSentences(partial, 0);
    expect(first.sentences).toHaveLength(1);
    expect(first.sentences[0]).toContain('twenty one milliamps');

    const second = extractCompleteSentences(partial + ' ohm resistor for softer light.', first.nextConsumedChars);
    expect(second.sentences).toHaveLength(1);
    expect(second.sentences[0]).toContain('four hundred seventy ohms');

    const rq = generateResistorQuizQuestion();
    expect(rq.bands.length).toBe(4);
    expect(rq.correctIndex).toBeGreaterThanOrEqual(0);
    expect(rq.correctIndex).toBeLessThan(rq.options.length);

    const cg = generateCurrentGuessQuestion();
    expect(cg.options[cg.correctIndex]).toBe(cg.correctMa);

    const bh = generateBugHuntQuestion();
    expect(bh.options.length).toBeGreaterThanOrEqual(3);
    expect(bh.correctIndex).toBeGreaterThanOrEqual(0);

    // 3 correct answers in a row unlock Quiz Champ flag
    useSparkyLiveStore.getState().recordGameAnswer(true);
    useSparkyLiveStore.getState().recordGameAnswer(true);
    const res3 = useSparkyLiveStore.getState().recordGameAnswer(true);
    expect(res3.justUnlockedChampion).toBe(true);
    expect(useSparkyLiveStore.getState().gameStats.quizChampionUnlocked).toBe(true);
  });

  it('every Sparky mood maps to and renders its matching glowing yellow visor face', () => {
    const allMoods = Object.keys(MOOD_TO_FACE) as SparkyMood[];
    expect(allMoods.length).toBeGreaterThanOrEqual(16);

    for (const mood of allMoods) {
      const expectedFace = MOOD_TO_FACE[mood];
      useSparkyLiveStore.getState().setMood(mood);
      expect(useSparkyLiveStore.getState().mood).toBe(mood);
      expect(resolveSparkyFace(mood)).toBe(expectedFace);

      const liteHtml = renderToStaticMarkup(
        React.createElement(Sparky2DLite, { mood, sizePx: 140 })
      );
      expect(liteHtml).toContain(`data-sparky-mood="${mood}"`);
      expect(liteHtml).toContain(`data-sparky-face="${expectedFace}"`);
    }

    // All 18 expression sheet faces render cleanly in SVG
    for (const faceId of ALL_SPARKY_FACES) {
      const faceHtml = renderToStaticMarkup(
        React.createElement('svg', { viewBox: '0 0 120 80' }, React.createElement(SparkyFaceSvg, { faceId }))
      );
      expect(faceHtml).toContain(`data-sparky-face="${faceId}"`);
    }
  });

  it('hiding Sparky, changing size, and muting sound update store and silence voice', () => {
    useSparkyLiveStore.getState().setVisible(false);
    expect(useSparkyLiveStore.getState().visible).toBe(false);

    useSparkyLiveStore.getState().setVisible(true);
    useSparkyLiveStore.getState().setSize('lg');
    expect(useSparkyLiveStore.getState().visible).toBe(true);
    expect(useSparkyLiveStore.getState().size).toBe('lg');

    const visibleHtml = renderToStaticMarkup(React.createElement(SparkyCharacterLayer));
    expect(visibleHtml).toContain('data-testid="sparky-live-layer"');

    const { synth, cancel } = createMockSynth();
    const voice = new SparkyVoiceController(synth);
    voice.speak('Hello student!');
    voice.setMuted(true);
    expect(cancel).toHaveBeenCalled();
    expect(voice.getSettings().muted).toBe(true);
    expect(voice.speak('Should remain quiet')).toBe(false);

    sparkyVoice.setMuted(true);
    expect(sparkyVoice.getSettings().muted).toBe(true);
    sparkyVoice.setMuted(false);
  });
});
