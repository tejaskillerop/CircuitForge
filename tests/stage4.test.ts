import { describe, expect, it, vi } from 'vitest';
import '@/parts';
import {
  analyzeMentorContext,
  buildAutoTeachReply,
  buildBasicChecksReply,
  buildSparkySystemPrompt,
  clearMentorApiKey,
  createMentorProvider,
  DEFAULT_MENTOR_SETTINGS,
  loadMentorSettings,
  PROVIDER_PRESETS,
  saveMentorSettings,
} from '@/mentor/aiProvider';
import { calculateLedBurnout } from '@/mentor/burnoutCalculator';
import { getCircuitMentorSnapshot } from '@/mentor/mentorHook';
import {
  BadgeProgressState,
  evaluateBadgeProgress,
  getStudentLevel,
} from '@/badges/badgeEngine';
import { STARTER_EXAMPLES } from '@/examples';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { getPartDefinition } from '@/parts/registry';
import { PartInstance, WireInstance } from '@/parts/types';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { runSmartChecker } from '@/checker/runner';

function makePart(
  instanceId: string,
  partId: string,
  props: Record<string, unknown> = {}
): PartInstance {
  const def = getPartDefinition(partId)!;
  return {
    instanceId,
    partId,
    x: 0,
    y: 0,
    rotation: 0,
    props: { ...def.defaultProps, ...props },
  };
}

function wire(id: string, p1: string, pin1: string, p2: string, pin2: string): WireInstance {
  return {
    id,
    from: { partInstanceId: p1, pinId: pin1 },
    to: { partInstanceId: p2, pinId: pin2 },
    color: '#ff6b3d',
  };
}

describe('Stage 4: Mentor Context Reader & Offline AI Engine', () => {
  it('reads exact simulated voltages and currents without inventing values', () => {
    useCircuitStore.getState().loadProject(
      {
        version: 1,
        projectName: 'LED Lab',
        backdrop: 'sunset-clouds',
        savedAt: '2026-01-01T00:00:00.000Z',
        arduinoCode: '',
        parts: [
          makePart('bat1', 'battery', { voltage: 9, internalResistance: 1.5 }),
          makePart('r1', 'resistor', { resistance: 330, powerRating: 0.25 }),
          makePart('led1', 'led', { color: 'red' }),
        ],
        wires: [
          wire('w1', 'bat1', 'pos', 'r1', 'a'),
          wire('w2', 'r1', 'b', 'led1', 'anode'),
          wire('w3', 'led1', 'cathode', 'bat1', 'neg'),
        ],
      },
      true
    );
    useCircuitStore.getState().toggleRunning(true);
    useSimulationStore.getState().recompute();

    const analysis = analyzeMentorContext();
    expect(analysis.isEmpty).toBe(false);
    expect(analysis.isHealthy).toBe(true);
    expect(analysis.summaryText).toContain('LED');
    expect(analysis.summaryText).toContain('21.08mA');

    const reply = buildBasicChecksReply({
      userMessage: 'Explain live voltages & currents',
      analysis,
    });
    expect(reply.text).toContain('21.08');
    expect(reply.text).toContain('LED');
  });

  it('refuses to invent numbers on an empty or standby circuit', () => {
    useCircuitStore.getState().newProject();
    useSimulationStore.getState().recompute();

    const emptyAnalysis = analyzeMentorContext();
    const emptyReply = buildBasicChecksReply({
      userMessage: 'What is the current?',
      analysis: emptyAnalysis,
    });
    expect(emptyReply.text.toLowerCase()).toContain('empty');

    useCircuitStore.getState().addPart('battery', 100, 100);
    useCircuitStore.getState().toggleRunning(false);
    useSimulationStore.getState().recompute();

    const standbyAnalysis = analyzeMentorContext();
    const standbyReply = buildBasicChecksReply({
      userMessage: 'What is the current?',
      analysis: standbyAnalysis,
    });
    expect(standbyReply.text).toContain('RUN');
  });

  it('explains LED overcurrent with Ohm’s Law, highlights pin, and executes Apply Fix', () => {
    useCircuitStore.getState().loadProject(
      {
        version: 1,
        projectName: 'Hot LED',
        backdrop: 'sunset-clouds',
        savedAt: '2026-01-01T00:00:00.000Z',
        arduinoCode: '',
        parts: [
          makePart('bat1', 'battery', { voltage: 9, internalResistance: 1.5 }),
          makePart('r1', 'resistor', { resistance: 100, powerRating: 0.25 }),
          makePart('led1', 'led', { color: 'red' }),
        ],
        wires: [
          wire('w1', 'bat1', 'pos', 'r1', 'a'),
          wire('w2', 'r1', 'b', 'led1', 'anode'),
          wire('w3', 'led1', 'cathode', 'bat1', 'neg'),
        ],
      },
      true
    );
    useCircuitStore.getState().toggleRunning(true);
    useSimulationStore.getState().recompute();

    const analysis = analyzeMentorContext();
    expect(analysis.primaryDiagnostic).not.toBeNull();

    const reply = buildBasicChecksReply({
      userMessage: 'Diagnose my circuit',
      analysis,
    });
    expect(reply.lawNote).toContain("Ohm's Law");
    expect(reply.highlight?.partInstanceIds).toContain('led1');
    expect(reply.quickFix).not.toBeNull();

    // Apply the deterministic fix
    const applied = reply.quickFix!.apply();
    expect(applied).toBe(true);
    useSimulationStore.getState().recompute();

    const after = analyzeMentorContext();
    expect(after.snapshot.checker.errorCount).toBe(0);
    const ledReading = after.partReadings.find((r) => r.instanceId === 'led1')!;
    expect(ledReading.maxCurrentMa).toBeLessThan(20);
  });

  it('teaches temperature sensor & newly added parts with 3 real-world project upgrades', () => {
    const analysis = analyzeMentorContext();
    const sensorReply = buildBasicChecksReply({
      userMessage: 'Teach me about a temperature sensor',
      analysis,
    });
    expect(sensorReply.text).toContain('Temperature Sensor');
    expect(sensorReply.upgrades).toHaveLength(3);
    expect(sensorReply.upgrades!.join(' ')).toMatch(/Baby Room|Greenhouse|Fridge/i);

    useCircuitStore.getState().newProject();
    const potId = useCircuitStore.getState().addPart('potentiometer', 200, 200)!;
    useSimulationStore.getState().recompute();
    const teachTip = buildAutoTeachReply('potentiometer', potId);
    expect(teachTip).not.toBeNull();
    expect(teachTip?.highlight?.partInstanceIds).toContain(potId);
  });

  it('calculates exact LED burnout voltage and resistor thresholds from real circuit values', () => {
    useCircuitStore.getState().loadProject(
      {
        version: 1,
        projectName: 'Burnout Check',
        backdrop: 'sunset-clouds',
        savedAt: '2026-01-01T00:00:00.000Z',
        arduinoCode: '',
        parts: [
          makePart('bat1', 'battery', { voltage: 9, internalResistance: 1.5 }),
          makePart('r1', 'resistor', { resistance: 330, powerRating: 0.25 }),
          makePart('led1', 'led', { color: 'red' }),
        ],
        wires: [
          wire('w1', 'bat1', 'pos', 'r1', 'a'),
          wire('w2', 'r1', 'b', 'led1', 'anode'),
          wire('w3', 'led1', 'cathode', 'bat1', 'neg'),
        ],
      },
      true
    );
    useCircuitStore.getState().toggleRunning(true);
    useSimulationStore.getState().recompute();

    const analysis = analyzeMentorContext();
    const calc = calculateLedBurnout(analysis.snapshot)!;
    expect(calc).not.toBeNull();
    // 2.0V + 0.03A * (330 + 1.5) = 11.945V -> 11.95V
    expect(calc.burnoutSupplyVoltageV).toBeCloseTo(11.95, 1);
    // (9 - 2) / 0.03 = 233.3 Ω
    expect(calc.burnoutResistanceOhms).toBeCloseTo(233.3, 0);

    const reply = buildBasicChecksReply({
      userMessage: 'At what point will my LED burn out?',
      analysis,
    });
    expect(reply.text).toContain('11.95V');
    expect(reply.text).toContain('233.3Ω');
  });

  it('returns fresh, non-repeating real-world project ideas across repeated asks', () => {
    const dimEx = STARTER_EXAMPLES.find((e) => e.id === 'potentiometer-dimmer')!;
    useCircuitStore.getState().loadProject(dimEx.project, true);
    useSimulationStore.getState().recompute();

    const analysis = analyzeMentorContext();
    const tracker = new Set<string>();

    const first = buildBasicChecksReply({
      userMessage: 'Give me real-world project ideas',
      analysis,
      alreadySuggestedIdeas: tracker,
    });
    const second = buildBasicChecksReply({
      userMessage: 'Give me another project idea',
      analysis,
      alreadySuggestedIdeas: tracker,
    });

    expect(first.upgrades).toHaveLength(3);
    expect(second.upgrades).toHaveLength(3);
    expect(first.upgrades!.join('|')).not.toBe(second.upgrades!.join('|'));
  });

  it('builds a grounded system prompt containing parts, wires, currents, checker, sketch, and serial', () => {
    const sensorEx = STARTER_EXAMPLES.find((e) => e.id === 'sensor-serial')!;
    useCircuitStore.getState().loadProject(sensorEx.project, true);
    useSimulationStore.getState().recompute();

    const analysis = analyzeMentorContext();
    const sysPrompt = buildSparkySystemPrompt(analysis);
    expect(sysPrompt).toContain('Sparky');
    expect(sysPrompt).toContain('Ohm’s Law');
    expect(sysPrompt).toContain('potentiometer');
    expect(sysPrompt).toContain('Sensor Monitor Ready!');
  });

  it('handles BYOK localStorage settings, missing/invalid/rate-limited key errors, and SSE streaming with history', async () => {
    // Polyfill minimal localStorage for Node Vitest environment if missing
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
      saveMentorSettings({
        provider: 'gemini',
        apiKey: 'AIzaTestKey123',
        baseUrl: PROVIDER_PRESETS.gemini.defaultBaseUrl,
        model: PROVIDER_PRESETS.gemini.defaultModel,
      });
      const loaded = loadMentorSettings();
      expect(loaded.provider).toBe('gemini');
      expect(loaded.apiKey).toBe('AIzaTestKey123');

      const cleared = clearMentorApiKey();
      expect(cleared.apiKey).toBe('');
      expect(cleared.provider).toBe('offline');

      // Missing key returns clear MISSING_KEY notice
      const analysis = analyzeMentorContext();
      const missingKeyProvider = createMentorProvider({
        ...DEFAULT_MENTOR_SETTINGS,
        provider: 'gemini',
        apiKey: '',
      });
      const missingRes = await missingKeyProvider.generateReply({
        userMessage: 'Hello',
        analysis,
      });
      expect(missingRes.errorCode).toBe('MISSING_KEY');

      // Invalid key (401) & Rate limit (429) & SSE Streaming with full chat history
      const prevFetch = globalThis.fetch;
      try {
        globalThis.fetch = vi.fn().mockResolvedValueOnce(
          new Response('API_KEY_INVALID', { status: 401 })
        );
        const invalidRes = await createMentorProvider({
          ...DEFAULT_MENTOR_SETTINGS,
          provider: 'gemini',
          apiKey: 'bad-key',
        }).generateReply({ userMessage: 'Hi', analysis });
        expect(invalidRes.errorCode).toBe('INVALID_KEY');

        globalThis.fetch = vi.fn().mockResolvedValueOnce(
          new Response('rate limit', { status: 429 })
        );
        const rateRes = await createMentorProvider({
          ...DEFAULT_MENTOR_SETTINGS,
          provider: 'groq',
          apiKey: 'gsk_test',
          baseUrl: PROVIDER_PRESETS.groq.defaultBaseUrl,
          model: PROVIDER_PRESETS.groq.defaultModel,
        }).generateReply({ userMessage: 'Hi', analysis });
        expect(rateRes.errorCode).toBe('RATE_LIMITED');

        // Streaming SSE test for OpenAI-compatible (Groq) forwarding full chat history
        const ssePayload =
          'data: {"choices":[{"delta":{"content":"Your LED "}}]}\n\n' +
          'data: {"choices":[{"delta":{"content":"is safe at 21 mA."}}]}\n\n' +
          'data: [DONE]\n\n';
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(ssePayload));
            controller.close();
          },
        });
        const fetchMock = vi.fn().mockResolvedValueOnce(
          new Response(stream, { status: 200 })
        );
        globalThis.fetch = fetchMock;

        const chunks: string[] = [];
        const streamRes = await createMentorProvider({
          ...DEFAULT_MENTOR_SETTINGS,
          provider: 'groq',
          apiKey: 'gsk_valid',
          baseUrl: PROVIDER_PRESETS.groq.defaultBaseUrl,
          model: PROVIDER_PRESETS.groq.defaultModel,
        }).generateReply({
          userMessage: 'And what about the resistor?',
          history: [
            { role: 'user', text: 'Check my LED' },
            { role: 'assistant', text: 'LED is at 21 mA.' },
          ],
          analysis,
          onChunk: (txt) => chunks.push(txt),
        });

        expect(streamRes.source).toBe('groq');
        expect(streamRes.text).toBe('Your LED is safe at 21 mA.');
        expect(chunks).toEqual(['Your LED ', 'Your LED is safe at 21 mA.']);

        const reqBody = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
        expect(reqBody.stream).toBe(true);
        expect(reqBody.messages).toHaveLength(4); // system + 2 history + latest user
        expect(reqBody.messages[1].content).toBe('Check my LED');
      } finally {
        globalThis.fetch = prevFetch;
      }
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: prevStorage,
      });
    }
  });
});

describe('Stage 4: Badge System & Student Levels', () => {
  it('maps earned badge counts to Beginner, Builder, and Maker levels', () => {
    expect(getStudentLevel(0)).toBe('Beginner');
    expect(getStudentLevel(1)).toBe('Beginner');
    expect(getStudentLevel(2)).toBe('Builder');
    expect(getStudentLevel(3)).toBe('Builder');
    expect(getStudentLevel(4)).toBe('Maker');
    expect(getStudentLevel(5)).toBe('Maker');
  });

  it('unlocks First Working Circuit and Fixed a Short Circuit across state transitions', () => {
    let badgeState: BadgeProgressState = {
      studentName: 'Test Student',
      earned: {},
      sawShortHazard: false,
    };

    // Step 1: Build a shorted battery circuit -> records sawShortHazard
    useCircuitStore.getState().loadProject(
      {
        version: 1,
        projectName: 'Short Test',
        backdrop: 'sunset-clouds',
        savedAt: '2026-01-01T00:00:00.000Z',
        arduinoCode: '',
        parts: [makePart('bat1', 'battery', { voltage: 9, internalResistance: 1.5 })],
        wires: [wire('w1', 'bat1', 'pos', 'bat1', 'neg')],
      },
      true
    );
    useCircuitStore.getState().toggleRunning(true);
    useSimulationStore.getState().recompute();

    const step1 = evaluateBadgeProgress(getCircuitMentorSnapshot(), badgeState);
    badgeState = step1.nextState;
    expect(badgeState.sawShortHazard).toBe(true);
    expect(badgeState.earned['fixed-short-circuit']).toBeUndefined();

    // Step 2: Fix into a healthy 9V + 330Ω + Red LED circuit -> unlocks BOTH badges!
    useCircuitStore.getState().loadProject(
      {
        version: 1,
        projectName: 'Fixed LED',
        backdrop: 'sunset-clouds',
        savedAt: '2026-01-01T00:00:00.000Z',
        arduinoCode: '',
        parts: [
          makePart('bat1', 'battery', { voltage: 9, internalResistance: 1.5 }),
          makePart('r1', 'resistor', { resistance: 330 }),
          makePart('led1', 'led', { color: 'red' }),
        ],
        wires: [
          wire('w1', 'bat1', 'pos', 'r1', 'a'),
          wire('w2', 'r1', 'b', 'led1', 'anode'),
          wire('w3', 'led1', 'cathode', 'bat1', 'neg'),
        ],
      },
      true
    );
    useCircuitStore.getState().toggleRunning(true);
    useSimulationStore.getState().recompute();

    const step2 = evaluateBadgeProgress(getCircuitMentorSnapshot(), badgeState);
    expect(step2.nextState.earned['first-working-circuit']).toBeDefined();
    expect(step2.nextState.earned['fixed-short-circuit']).toBeDefined();
    expect(getStudentLevel(Object.keys(step2.nextState.earned).length)).toBe('Builder');
  });

  it('unlocks Arduino Sketch, Sensor Project, and Real-World Solution on applied builds', () => {
    const dimEx = STARTER_EXAMPLES.find((e) => e.id === 'potentiometer-dimmer')!;
    const snap = solveCircuitDC(dimEx.project.parts, dimEx.project.wires, 0.1, true);
    const diags = runSmartChecker(dimEx.project.parts, dimEx.project.wires, snap);

    // Construct a representative MentorCircuitSnapshot matching running Potentiometer Dimmer
    const mentorSnap = {
      schemaVersion: '1.0' as const,
      capturedAt: new Date().toISOString(),
      projectName: dimEx.project.projectName,
      isRunning: true,
      simTimeMs: 100,
      parts: dimEx.project.parts.map((p) => {
        const def = getPartDefinition(p.partId)!;
        return {
          instanceId: p.instanceId,
          partId: p.partId,
          name: def.name,
          category: def.category,
          x: p.x,
          y: p.y,
          rotation: p.rotation,
          props: p.props,
          powerMw: 10,
          liveReading: null,
          pins: def.pins.map((pin) => ({
            id: pin.id,
            name: pin.name,
            electricalType: pin.electricalType,
            voltageV: p.partId === 'arduino-uno' && pin.id === 'D9' ? 3.7 : 0,
            currentMa: p.partId === 'arduino-uno' && pin.id === 'D9' ? 7.1 : 0,
          })),
        };
      }),
      wires: dimEx.project.wires.map((w) => ({
        id: w.id,
        from: w.from,
        to: w.to,
        color: w.color,
        voltageV: 3.7,
        currentMa: 7.1,
      })),
      checker: {
        errorCount: diags.filter((d) => d.severity === 'error').length,
        warningCount: diags.filter((d) => d.severity === 'warning').length,
        diagnostics: diags,
      },
      arduino: {
        hasUno: true,
        code: dimEx.project.arduinoCode,
        compiledOk: true,
        compileMessage: 'OK',
        baudRate: 9600,
        serialOutput: 'PWM duty: 190\r\n',
        serialLines: ['PWM duty: 190'],
      },
    };

    const res = evaluateBadgeProgress(mentorSnap, {
      studentName: 'Maker',
      earned: { 'fixed-short-circuit': '2026-01-01' },
      sawShortHazard: true,
    });

    expect(res.nextState.earned['first-working-circuit']).toBeDefined();
    expect(res.nextState.earned['first-arduino-sketch']).toBeDefined();
    expect(res.nextState.earned['first-sensor-project']).toBeDefined();
    expect(res.nextState.earned['real-world-solution']).toBeDefined();
    expect(getStudentLevel(Object.keys(res.nextState.earned).length)).toBe('Maker');
  });
});
