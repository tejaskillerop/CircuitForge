import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/parts';
import { getPartDefinition } from '@/parts/registry';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import {
  addPartTool,
  connectPinsTool,
  isMainsVoltageIdea,
  MAX_BUILD_PARTS,
  searchPartsLibraryTool,
  validateBuildPlan,
} from '@/mentor/builderTools';
import {
  applyFollowUpAction,
  buildClarifyingQuestions,
  executeBuilderPlan,
  planProjectIdea,
  synthesizeOfflinePlan,
} from '@/mentor/builderPlanner';
import { BuilderPlan } from '@/mentor/builderTypes';

describe('Sparky Builder Agent', () => {
  beforeEach(() => {
    useCircuitStore.getState().loadProject(
      {
        version: 1,
        projectName: 'Blank Workbench',
        backdrop: 'sunset-clouds',
        savedAt: '2026-01-01T00:00:00.000Z',
        arduinoCode: '// initial sketch',
        parts: [],
        wires: [],
      },
      true
    );
    useSimulationStore.getState().recompute();
  });

  it('builds five distinct student project ideas cleanly with 0 Smart Checker errors and only valid parts & pins', async () => {
    const sampleIdeas = [
      '9V battery night light',
      'Arduino temperature alarm',
      'Arduino touchless servo gate',
      '5V USB switched LED lamp',
      'Arduino plant watering alarm',
    ];

    for (const idea of sampleIdeas) {
      useCircuitStore.getState().newProject();
      const outcome = await planProjectIdea(idea, {}, { skipCloud: true });
      expect(outcome.status).toBe('plan');
      if (outcome.status !== 'plan') continue;

      const validation = validateBuildPlan(outcome.plan);
      expect(validation.ok, `Validation failed for "${idea}": ${JSON.stringify(validation.issues)}`).toBe(
        true
      );

      const report = await executeBuilderPlan(outcome.plan, { stepDelayMs: 0 });
      expect(report.success).toBe(true);
      expect(report.errorCount, `Checker errors for "${idea}"`).toBe(0);
      expect(report.measuredReadings.length).toBeGreaterThan(0);

      // Verify every placed part & every connected pin exists in the real registry
      const state = useCircuitStore.getState();
      expect(state.parts.length).toBeLessThanOrEqual(MAX_BUILD_PARTS);
      for (const p of state.parts) {
        expect(getPartDefinition(p.partId)).toBeDefined();
      }
      for (const w of state.wires) {
        const fromPart = state.parts.find((p) => p.instanceId === w.from.partInstanceId)!;
        const toPart = state.parts.find((p) => p.instanceId === w.to.partInstanceId)!;
        expect(fromPart).toBeDefined();
        expect(toPart).toBeDefined();
        expect(getPartDefinition(fromPart.partId)!.pins.some((pin) => pin.id === w.from.pinId)).toBe(
          true
        );
        expect(getPartDefinition(toPart.partId)!.pins.some((pin) => pin.id === w.to.pinId)).toBe(
          true
        );
      }

      if (idea.includes('Arduino')) {
        expect(report.arduinoLoaded).toBe(true);
        expect(useSimulationStore.getState().compileStatus?.ok).toBe(true);
      }
    }
  });

  it('rejects any invented part ID or invalid pin name and suggests the closest real part', () => {
    const searchHits = searchPartsLibraryTool('capacitor');
    expect(searchHits.length).toBeGreaterThan(0);

    const badPartRes = addPartTool('flux-capacitor-9000', 100, 100);
    expect(badPartRes.ok).toBe(false);
    expect(badPartRes.error).toContain('does not exist');
    expect(badPartRes.suggestion).toContain('capacitor');

    const ledId = useCircuitStore.getState().addPart('led', 100, 100)!;
    const batId = useCircuitStore.getState().addPart('battery', 240, 100)!;
    const badPinRes = connectPinsTool(
      { partInstanceId: batId, pinId: 'pos' },
      { partInstanceId: ledId, pinId: 'imaginary_pin' }
    );
    expect(badPinRes.ok).toBe(false);
    expect(badPinRes.error).toContain('imaginary_pin');
    expect(badPinRes.suggestion).toContain('anode');

    const oversizedParts = Array.from({ length: MAX_BUILD_PARTS + 1 }, (_, i) => ({
      refId: `r_${i}`,
      partId: 'resistor',
      x: i * 40,
      y: 100,
      why: 'Test cap',
      lawNote: "Ohm's Law",
    }));
    const oversizedValidation = validateBuildPlan({
      id: 'too_big',
      projectName: 'Too Big',
      powerSummary: '9V',
      boardSummary: 'None',
      summary: 'Test cap',
      parts: oversizedParts,
      wires: [],
      circuitLaws: [],
      followUps: [],
      source: 'offline',
    });
    expect(oversizedValidation.ok).toBe(false);
    expect(oversizedValidation.issues.some((i) => i.code === 'TOO_MANY_PARTS')).toBe(true);
  });

  it('restores the entire previous circuit, wires, project name, and Arduino sketch in ONE undo step', async () => {
    const batId = useCircuitStore.getState().addPart('battery', 100, 120)!;
    const rId = useCircuitStore.getState().addPart('resistor', 240, 120)!;
    useCircuitStore.getState().addWire(
      { partInstanceId: batId, pinId: 'pos' },
      { partInstanceId: rId, pinId: 'a' }
    );
    useCircuitStore.getState().setProjectName('Student Existing Build');
    useCircuitStore.getState().setArduinoCode('// preserve my sketch');

    const beforePartsCount = useCircuitStore.getState().parts.length;
    const beforeWiresCount = useCircuitStore.getState().wires.length;

    const plan = synthesizeOfflinePlan('Arduino temperature alarm');
    const report = await executeBuilderPlan(plan, { stepDelayMs: 0 });
    expect(report.success).toBe(true);
    expect(useCircuitStore.getState().projectName).toBe('LM35 Temperature Alarm');
    expect(useCircuitStore.getState().parts.length).toBeGreaterThan(beforePartsCount);

    // One single undo restores everything
    useCircuitStore.getState().undo();
    const afterUndo = useCircuitStore.getState();
    expect(afterUndo.parts).toHaveLength(beforePartsCount);
    expect(afterUndo.wires).toHaveLength(beforeWiresCount);
    expect(afterUndo.projectName).toBe('Student Existing Build');
    expect(afterUndo.arduinoCode).toBe('// preserve my sketch');
  });

  it('refuses mains AC voltage ideas, asks at most 2 clarifying questions when needed, and ignores cloud hallucinations', async () => {
    const mains = isMainsVoltageIdea('Build a 220V AC wall outlet smart dimmer');
    expect(mains.isMains).toBe(true);

    const outcome = await planProjectIdea('240V mains water heater relay controller');
    expect(outcome.status).toBe('refuse');

    const clarifyQuestions = buildClarifyingQuestions('night light');
    expect(clarifyQuestions.length).toBeGreaterThan(0);
    expect(clarifyQuestions.length).toBeLessThanOrEqual(2);

    // Cloud returns an invalid invented part -> planner rejects hallucinated plan & returns valid blueprint
    const prevFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(
        `data: {"text": ${JSON.stringify(
          JSON.stringify({
            projectName: 'Bad Cloud Plan',
            parts: [{ refId: 'x', partId: 'quantum-flux-diode', x: 0, y: 0 }],
            wires: [{ fromRef: 'x', fromPinId: 'magic', toRef: 'x', toPinId: 'z' }],
          })
        )}}\n\ndata: [DONE]\n\n`,
        { status: 200 }
      )
    ) as typeof fetch;

    try {
      const guarded = await planProjectIdea('9V battery night light');
      expect(guarded.status).toBe('plan');
      if (guarded.status === 'plan') {
        expect(validateBuildPlan(guarded.plan).ok).toBe(true);
        expect(guarded.plan.parts.some((p) => p.partId === 'ldr')).toBe(true);
      }
    } finally {
      globalThis.fetch = prevFetch;
    }
  });

  it('self-check auto-repairs LED without resistor / missing ground and supports follow-up edits', async () => {
    // Intentionally flawed plan: 9V battery directly across LED with NO resistor and NO ground
    const flawedPlan: BuilderPlan = {
      id: 'flawed_led',
      projectName: 'Unprotected LED',
      powerSummary: '9V Battery',
      boardSummary: 'None',
      summary: 'Intentional test flaw',
      parts: [
        {
          refId: 'bat',
          partId: 'battery',
          x: 80,
          y: 160,
          props: { voltage: 9, internalResistance: 1.5 },
          why: '9V Supply',
          lawNote: 'DC source',
        },
        {
          refId: 'led',
          partId: 'led',
          x: 280,
          y: 160,
          props: { color: 'red' },
          why: 'Red LED',
          lawNote: 'Vf ≈ 2V',
        },
      ],
      wires: [
        { fromRef: 'bat', fromPinId: 'pos', toRef: 'led', toPinId: 'anode' },
        { fromRef: 'led', fromPinId: 'cathode', toRef: 'bat', toPinId: 'neg' },
      ],
      circuitLaws: [],
      followUps: [],
      source: 'offline',
    };

    const report = await executeBuilderPlan(flawedPlan, { stepDelayMs: 0 });
    expect(report.success).toBe(true);
    expect(report.repairedChanges.length).toBeGreaterThan(0);
    expect(report.errorCount).toBe(0);
    expect(useCircuitStore.getState().parts.some((p) => p.partId === 'resistor')).toBe(true);

    // Follow-up: Make it brighter + Add a buzzer cleanly without breaking checker
    const brighter = await applyFollowUpAction('make-brighter');
    expect('errorCount' in brighter && brighter.errorCount).toBe(0);

    const withBuzzer = await applyFollowUpAction('add-buzzer');
    expect('errorCount' in withBuzzer && withBuzzer.errorCount).toBe(0);
    expect(useCircuitStore.getState().parts.some((p) => p.partId === 'buzzer')).toBe(true);
  });
});
