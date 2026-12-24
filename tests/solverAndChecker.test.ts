import { describe, expect, it } from 'vitest';
import '@/parts';
import { getAllParts } from '@/parts/registry';
import { getPartDefinition } from '@/parts/registry';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { runSmartChecker } from '@/checker/runner';
import { PartInstance, WireInstance } from '@/parts/types';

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

describe('Plugin Library Registration', () => {
  it('registers all 44 expected electronic components', () => {
    const parts = getAllParts();
    expect(parts.length).toBeGreaterThanOrEqual(44);
    const ids = new Set(parts.map((p) => p.id));
    for (const expected of [
      'battery',
      'usb-power',
      'ground',
      'resistor',
      'capacitor',
      'inductor',
      'diode',
      'led',
      'buzzer',
      'dc-motor',
      'servo',
      'push-button',
      'toggle-switch',
      'potentiometer',
      'npn-transistor',
      'l293d',
      'timer-555',
      'arduino-uno',
    ]) {
      expect(ids.has(expected)).toBe(true);
    }
  });
});

describe('Textbook DC Circuit Solver Verification', () => {
  it('solves 9V battery + 330Ω resistor + Red LED (Vf=2.0V) to ~21.2 mA', () => {
    const parts = [
      makePart('bat1', 'battery', { voltage: 9 }),
      makePart('r1', 'resistor', { resistance: 330 }),
      makePart('led1', 'led', { color: 'red' }),
    ];
    const wires = [
      wire('w1', 'bat1', 'pos', 'r1', 'a'),
      wire('w2', 'r1', 'b', 'led1', 'anode'),
      wire('w3', 'led1', 'cathode', 'bat1', 'neg'),
    ];

    const snap = solveCircuitDC(parts, wires);
    expect(snap.converged).toBe(true);
    expect(snap.singularMatrix).toBe(false);

    const ledAmps = Math.abs(snap.partStates.led1.pinCurrents.anode);
    const ledMa = ledAmps * 1000;
    // Textbook: (9.0 - 2.0) / 330 = 21.21 mA
    expect(ledMa).toBeGreaterThan(20.9);
    expect(ledMa).toBeLessThan(21.4);

    const ledVf =
      snap.partStates.led1.pinVoltages.anode - snap.partStates.led1.pinVoltages.cathode;
    expect(ledVf).toBeCloseTo(2.01, 1);

    const resPowerMw = snap.partStates.r1.powerWatts * 1000;
    // P = (7V)^2 / 330 ≈ 148.5 mW
    expect(resPowerMw).toBeGreaterThan(145);
    expect(resPowerMw).toBeLessThan(152);

    // Every wire carries ~21.2 mA
    expect(snap.wireMetrics.w1.current * 1000).toBeCloseTo(ledMa, 1);
    expect(snap.wireMetrics.w2.current * 1000).toBeCloseTo(ledMa, 1);
    expect(snap.wireMetrics.w3.current * 1000).toBeCloseTo(ledMa, 1);
  });

  it('uses ~3.0V forward drop for Blue & White LEDs (5V + 100Ω -> ~20 mA)', () => {
    for (const color of ['blue', 'white'] as const) {
      const parts = [
        makePart('usb1', 'usb-power', { voltage: 5 }),
        makePart('r1', 'resistor', { resistance: 100 }),
        makePart('led1', 'led', { color }),
      ];
      const wires = [
        wire('w1', 'usb1', 'vcc', 'r1', 'a'),
        wire('w2', 'r1', 'b', 'led1', 'anode'),
        wire('w3', 'led1', 'cathode', 'usb1', 'gnd'),
      ];
      const snap = solveCircuitDC(parts, wires);
      const ledMa = Math.abs(snap.partStates.led1.pinCurrents.anode) * 1000;
      // (5 - 3) / 100 = 20.0 mA
      expect(ledMa).toBeGreaterThan(19.5);
      expect(ledMa).toBeLessThan(20.3);
    }
  });

  it('solves a 10V 1kΩ + 1kΩ voltage divider to 5.00V and 5.00 mA', () => {
    const parts = [
      makePart('bat1', 'battery', { voltage: 10 }),
      makePart('r1', 'resistor', { resistance: 1000 }),
      makePart('r2', 'resistor', { resistance: 1000 }),
    ];
    const wires = [
      wire('w1', 'bat1', 'pos', 'r1', 'a'),
      wire('w2', 'r1', 'b', 'r2', 'a'),
      wire('w3', 'r2', 'b', 'bat1', 'neg'),
    ];
    const snap = solveCircuitDC(parts, wires);
    expect(snap.partStates.r2.pinVoltages.a).toBeCloseTo(5.0, 2);
    expect(Math.abs(snap.partStates.r1.pinCurrents.a) * 1000).toBeCloseTo(5.0, 2);
  });

  it('solves parallel 300Ω || 600Ω across 12V (Req = 200Ω, Itot = 60 mA)', () => {
    const parts = [
      makePart('bat1', 'battery', { voltage: 12, internalResistance: 0.01 }),
      makePart('r1', 'resistor', { resistance: 300 }),
      makePart('r2', 'resistor', { resistance: 600 }),
    ];
    const wires = [
      wire('w1', 'bat1', 'pos', 'r1', 'a'),
      wire('w2', 'bat1', 'pos', 'r2', 'a'),
      wire('w3', 'r1', 'b', 'bat1', 'neg'),
      wire('w4', 'r2', 'b', 'bat1', 'neg'),
    ];
    const snap = solveCircuitDC(parts, wires);
    const i1Ma = Math.abs(snap.partStates.r1.pinCurrents.a) * 1000;
    const i2Ma = Math.abs(snap.partStates.r2.pinCurrents.a) * 1000;
    const iBatMa = Math.abs(snap.partStates.bat1.pinCurrents.pos) * 1000;

    expect(i1Ma).toBeCloseTo(40.0, 1);
    expect(i2Ma).toBeCloseTo(20.0, 1);
    expect(iBatMa).toBeCloseTo(60.0, 1);
  });

  it('blocks current on a reverse-biased LED and detects burnout on unresisted LED', () => {
    const revParts = [
      makePart('bat1', 'battery', { voltage: 9 }),
      makePart('led1', 'led', { color: 'red' }),
    ];
    const revWires = [
      wire('w1', 'bat1', 'pos', 'led1', 'cathode'),
      wire('w2', 'led1', 'anode', 'bat1', 'neg'),
    ];
    const revSnap = solveCircuitDC(revParts, revWires);
    expect(Math.abs(revSnap.partStates.led1.pinCurrents.anode) * 1000).toBeLessThan(0.01);

    const hotWires = [
      wire('w1', 'bat1', 'pos', 'led1', 'anode'),
      wire('w2', 'led1', 'cathode', 'bat1', 'neg'),
    ];
    const hotSnap = solveCircuitDC(revParts, hotWires);
    const ledDef = getPartDefinition('led')!;
    const reading = ledDef.getLiveReading!(hotSnap.partStates.led1, revParts[1].props);
    expect(reading?.burnedOut).toBe(true);
  });

  it('switches an LED ON and OFF through an NPN transistor', () => {
    const parts = [
      makePart('bat1', 'battery', { voltage: 9 }),
      makePart('rc', 'resistor', { resistance: 330 }),
      makePart('led1', 'led', { color: 'red' }),
      makePart('q1', 'npn-transistor', { beta: 100 }),
      makePart('rb', 'resistor', { resistance: 2200 }),
      makePart('sw1', 'toggle-switch', { closed: true }),
      makePart('gnd1', 'ground'),
    ];
    const wires = [
      wire('w1', 'bat1', 'neg', 'gnd1', 'gnd'),
      wire('w2', 'q1', 'emitter', 'gnd1', 'gnd'),
      wire('w3', 'bat1', 'pos', 'rc', 'a'),
      wire('w4', 'rc', 'b', 'led1', 'anode'),
      wire('w5', 'led1', 'cathode', 'q1', 'collector'),
      wire('w6', 'bat1', 'pos', 'sw1', 'a'),
      wire('w7', 'sw1', 'b', 'rb', 'a'),
      wire('w8', 'rb', 'b', 'q1', 'base'),
    ];

    const onSnap = solveCircuitDC(parts, wires);
    const onMa = Math.abs(onSnap.partStates.led1.pinCurrents.anode) * 1000;
    expect(onMa).toBeGreaterThan(15);

    const offParts = parts.map((p) =>
      p.instanceId === 'sw1' ? { ...p, props: { closed: false } } : p
    );
    const offSnap = solveCircuitDC(offParts, wires);
    const offMa = Math.abs(offSnap.partStates.led1.pinCurrents.anode) * 1000;
    expect(offMa).toBeLessThan(0.05);
  });
  it('solves Arduino Uno D13 HIGH -> 220Ω resistor -> Red LED -> GND to ~13.6 mA (~14 mA)', () => {
    const parts = [
      makePart('uno1', 'arduino-uno', { d13High: true }),
      makePart('r1', 'resistor', { resistance: 220 }),
      makePart('led1', 'led', { color: 'red' }),
      makePart('gnd1', 'ground'),
    ];
    const wires = [
      wire('w1', 'uno1', 'D13', 'r1', 'a'),
      wire('w2', 'r1', 'b', 'led1', 'anode'),
      wire('w3', 'led1', 'cathode', 'uno1', 'GND'),
      wire('w4', 'uno1', 'GND', 'gnd1', 'gnd'),
    ];
    const snap = solveCircuitDC(parts, wires);
    const ledMa = Math.abs(snap.partStates.led1.pinCurrents.anode) * 1000;
    // Textbook: (5.0 - 2.0) / 220 = 13.64 mA (about 14 mA)
    expect(ledMa).toBeGreaterThan(13.3);
    expect(ledMa).toBeLessThan(14.0);
    const diags = runSmartChecker(parts, wires, snap);
    expect(diags).toHaveLength(0);
  });
});

describe('Smart Checker Plain-Language Diagnostics', () => {
  it('passes cleanly with zero warnings on a healthy 9V + 330Ω + Red LED circuit', () => {
    const parts = [
      makePart('bat1', 'battery', { voltage: 9 }),
      makePart('r1', 'resistor', { resistance: 330 }),
      makePart('led1', 'led', { color: 'red' }),
    ];
    const wires = [
      wire('w1', 'bat1', 'pos', 'r1', 'a'),
      wire('w2', 'r1', 'b', 'led1', 'anode'),
      wire('w3', 'led1', 'cathode', 'bat1', 'neg'),
    ];
    const snap = solveCircuitDC(parts, wires);
    const diags = runSmartChecker(parts, wires, snap);
    expect(diags).toHaveLength(0);
  });

  it('catches an LED without a resistor and highlights the LED + Anode pin', () => {
    const parts = [
      makePart('bat1', 'battery', { voltage: 9 }),
      makePart('led1', 'led', { color: 'red' }),
    ];
    const wires = [
      wire('w1', 'bat1', 'pos', 'led1', 'anode'),
      wire('w2', 'led1', 'cathode', 'bat1', 'neg'),
    ];
    const snap = solveCircuitDC(parts, wires);
    const diags = runSmartChecker(parts, wires, snap);
    const ledErr = diags.find((d) => d.id.startsWith('led_no_res_'));
    expect(ledErr).toBeDefined();
    expect(ledErr?.severity).toBe('error');
    expect(ledErr?.partInstanceIds).toContain('led1');
    expect(ledErr?.pinRefs).toContainEqual({ partInstanceId: 'led1', pinId: 'anode' });
  });

  it('catches a direct battery short circuit', () => {
    const parts = [makePart('bat1', 'battery', { voltage: 9 })];
    const wires = [wire('w1', 'bat1', 'pos', 'bat1', 'neg')];
    const snap = solveCircuitDC(parts, wires);
    const diags = runSmartChecker(parts, wires, snap);
    expect(diags.some((d) => d.severity === 'error' && d.title.includes('Short'))).toBe(true);
  });

  it('catches a DC motor wired directly to an Arduino pin and missing ground', () => {
    const parts = [
      makePart('uno1', 'arduino-uno'),
      makePart('m1', 'dc-motor'),
    ];
    const wires = [
      wire('w1', 'uno1', 'D13', 'm1', 'a'),
      wire('w2', 'm1', 'b', 'uno1', 'GND'),
    ];
    const snap = solveCircuitDC(parts, wires);
    const diags = runSmartChecker(parts, wires, snap);
    const motorErr = diags.find((d) => d.id.startsWith('global_mcu_inductive_'));
    expect(motorErr).toBeDefined();
    expect(motorErr?.partInstanceIds).toContain('uno1');
    expect(motorErr?.partInstanceIds).toContain('m1');
  });

  it('catches floating required pins', () => {
    const parts = [
      makePart('bat1', 'battery', { voltage: 9 }),
      makePart('r1', 'resistor', { resistance: 330 }),
    ];
    const wires = [wire('w1', 'bat1', 'pos', 'r1', 'a')];
    const snap = solveCircuitDC(parts, wires);
    const diags = runSmartChecker(parts, wires, snap);
    expect(diags.some((d) => d.id === 'global_floating_r1')).toBe(true);
  });
});
