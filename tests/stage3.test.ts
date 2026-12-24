import { describe, expect, it } from 'vitest';
import '@/parts';
import { compileArduinoSketch } from '@/engine/arduinoCompiler';
import { ARDUINO_PIN_MAP, AvrRunner, UnoPinElectricalState } from '@/engine/avrRunner';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { runSmartChecker } from '@/checker/runner';
import { STARTER_EXAMPLES } from '@/examples';
import { getPartDefinition } from '@/parts/registry';
import { PartInstance, WireInstance } from '@/parts/types';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
import { getCircuitMentorSnapshot } from '@/mentor/mentorHook';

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

function readUnoPins(runner: AvrRunner): Record<string, UnoPinElectricalState> {
  const out: Record<string, UnoPinElectricalState> = {};
  for (const pinId of Object.keys(ARDUINO_PIN_MAP)) {
    out[pinId] = runner.getPinState(pinId);
  }
  return out;
}

describe('Stage 3: avr8js Compiler & Execution', () => {
  it('compiles and executes a Blink sketch in avr8js, toggling real LED current ON -> OFF -> ON', () => {
    const blinkExample = STARTER_EXAMPLES.find((e) => e.id === 'blinking-led')!;
    const compiled = compileArduinoSketch(blinkExample.project.arduinoCode);
    expect(compiled.ok).toBe(true);
    expect(compiled.progMem).toBeDefined();

    const runner = new AvrRunner(compiled.progMem!);
    const { parts, wires } = blinkExample.project;

    // t = 50ms -> inside first digitalWrite(13, HIGH); delay(500);
    runner.stepMs(50);
    const snapOn1 = solveCircuitDC(parts, wires, 0.05, true, {
      uno_1: { unoPins: readUnoPins(runner) },
    });
    const ledMaOn1 = Math.abs(snapOn1.partStates.led_1.pinCurrents.anode) * 1000;
    expect(ledMaOn1).toBeGreaterThan(13.0);
    expect(ledMaOn1).toBeLessThan(14.0);
    expect(runner.getSerialOutput()).toContain('Blink example started!');

    // Advance 500ms -> now inside digitalWrite(13, LOW); delay(500);
    runner.stepMs(500);
    const snapOff = solveCircuitDC(parts, wires, 0.55, true, {
      uno_1: { unoPins: readUnoPins(runner) },
    });
    const ledMaOff = Math.abs(snapOff.partStates.led_1.pinCurrents.anode) * 1000;
    expect(ledMaOff).toBeLessThan(0.05);

    // Advance another 500ms -> toggles back HIGH!
    runner.stepMs(500);
    const snapOn2 = solveCircuitDC(parts, wires, 1.05, true, {
      uno_1: { unoPins: readUnoPins(runner) },
    });
    const ledMaOn2 = Math.abs(snapOn2.partStates.led_1.pinCurrents.anode) * 1000;
    expect(ledMaOn2).toBeGreaterThan(13.0);
  }, 15000);

  it('supports digitalRead with INPUT_PULLUP for button-controlled LED', () => {
    const btnEx = STARTER_EXAMPLES.find((e) => e.id === 'button-led')!;
    const compiled = compileArduinoSketch(btnEx.project.arduinoCode);
    expect(compiled.ok).toBe(true);

    const runner = new AvrRunner(compiled.progMem!);
    // Button open -> D2 pulled HIGH (5V)
    runner.stepMs(5);
    runner.setExternalPinVoltage('D2', 5.0);
    runner.stepMs(25);
    expect(runner.getPinState('D13').voltage).toBe(0);

    // Button pressed -> D2 pulled LOW (0V)
    runner.setExternalPinVoltage('D2', 0.0);
    runner.stepMs(25);
    expect(runner.getPinState('D13').voltage).toBe(5.0);
  });

  it('supports analogRead, map(), analogWrite PWM, and Serial output', () => {
    const dimEx = STARTER_EXAMPLES.find((e) => e.id === 'potentiometer-dimmer')!;
    const compiled = compileArduinoSketch(dimEx.project.arduinoCode);
    expect(compiled.ok).toBe(true);

    const runner = new AvrRunner(compiled.progMem!);
    runner.stepMs(5);
    // Feed 3.75V (75% of 5V) to A0 and advance past delay(100) so loop() samples A0
    runner.setExternalPinVoltage('A0', 3.75);
    runner.stepMs(140);

    const d9 = runner.getPinState('D9');
    expect(d9.isOutput).toBe(true);
    expect(d9.pwmDuty).not.toBeNull();
    expect(d9.voltage).toBeGreaterThan(3.4);
    expect(d9.voltage).toBeLessThan(4.0);
    expect(runner.getSerialOutput()).toContain('PWM duty: 191');
  });

  it('returns friendly line-numbered compile errors for invalid sketches', () => {
    const missingSemi = compileArduinoSketch(`
      void setup() {
        pinMode(13, OUTPUT)
      }
      void loop() {}
    `);
    expect(missingSemi.ok).toBe(false);
    expect(missingSemi.errorLine).toBe(3);
    expect(missingSemi.error).toContain("Missing ';'");

    const missingLoop = compileArduinoSketch(`void setup() {}`);
    expect(missingLoop.ok).toBe(false);
    expect(missingLoop.error).toContain('loop()');
  });
});

describe('Stage 3: Battery Internal Resistance & Starter Examples', () => {
  it('models battery internal resistance so a dead short produces a believable few amps and sags', () => {
    const parts = [makePart('bat1', 'battery', { voltage: 9, internalResistance: 1.5 })];
    const wires = [wire('w1', 'bat1', 'pos', 'bat1', 'neg')];

    const snap = solveCircuitDC(parts, wires);
    const shortAmps = Math.abs(snap.partStates.bat1.pinCurrents.pos);
    const terminalV = snap.partStates.bat1.pinVoltages.pos - snap.partStates.bat1.pinVoltages.neg;

    // 9V / 1.5Ω = 6.00 A, terminal voltage sags to 0.00 V
    expect(shortAmps).toBeCloseTo(6.0, 1);
    expect(terminalV).toBeCloseTo(0.0, 2);

    const diags = runSmartChecker(parts, wires, snap);
    expect(diags.some((d) => d.title.includes('Short'))).toBe(true);
  });

  it('all 5 core starter examples compile cleanly and have 0 Smart Checker issues', () => {
    const coreFive = STARTER_EXAMPLES.slice(0, 5);
    expect(coreFive).toHaveLength(5);

    for (const ex of coreFive) {
      const compiled = compileArduinoSketch(ex.project.arduinoCode);
      expect(compiled.ok).toBe(true);

      const runner = new AvrRunner(compiled.progMem!);
      runner.stepMs(30);
      const uno = ex.project.parts.find((p) => p.partId === 'arduino-uno');
      const internal = uno ? { [uno.instanceId]: { unoPins: readUnoPins(runner) } } : undefined;

      const snap = solveCircuitDC(ex.project.parts, ex.project.wires, 0.03, true, internal);
      const diags = runSmartChecker(ex.project.parts, ex.project.wires, snap);
      expect(diags).toHaveLength(0);
    }
  });
});

describe('Stage 3: Read-Only Mentor Hook API', () => {
  it('exposes a deeply frozen, stable snapshot of circuit, telemetry, checker, and sketch state', () => {
    const blinkEx = STARTER_EXAMPLES[0];
    useCircuitStore.getState().loadProject(blinkEx.project, true);
    useSimulationStore.getState().recompute();

    const mentor = getCircuitMentorSnapshot();
    expect(mentor.schemaVersion).toBe('1.0');
    expect(Object.isFrozen(mentor)).toBe(true);
    expect(Object.isFrozen(mentor.parts)).toBe(true);
    expect(Object.isFrozen(mentor.wires)).toBe(true);
    expect(mentor.parts.length).toBe(blinkEx.project.parts.length);
    expect(mentor.wires.length).toBe(blinkEx.project.wires.length);
    expect(mentor.arduino.hasUno).toBe(true);
    expect(mentor.arduino.code).toContain('digitalWrite');
    expect(mentor.checker.errorCount).toBe(0);
  });
});
