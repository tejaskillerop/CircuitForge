import { describe, expect, it } from 'vitest';
import '@/parts';
import { getAllParts, getPartDefinition } from '@/parts/registry';
import { MINOR_EXAMPLES, MAJOR_EXAMPLES, STARTER_EXAMPLES } from '@/examples';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { runSmartChecker } from '@/checker/runner';
import { compileArduinoSketch } from '@/engine/arduinoCompiler';
import { buildCircuitReport, bomToCsv } from '@/report/reportBuilder';
import {
  buildShareUrl,
  decodeProjectSharePayload,
  encodeProjectSharePayload,
  readSharedProjectFromHash,
} from '@/state/shareUrl';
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

describe('Datasheet Pin Count & Pinout Audit (All 27 Parts)', () => {
  const EXPECTED_PIN_COUNTS: Record<string, number> = {
    'arduino-uno': 37,
    l293d: 16,
    'lcd-16x2': 16,
    'seven-segment': 10,
    'timer-555': 8,
    relay: 5,
    'push-button': 4,
    'usb-power': 4,
    dht11: 4,
    'ultrasonic-hcsr04': 4,
    'npn-transistor': 3,
    'toggle-switch': 3,
    potentiometer: 3,
    servo: 3,
    lm35: 3,
    'ir-sensor': 3,
    battery: 2,
    resistor: 2,
    capacitor: 2,
    inductor: 2,
    diode: 2,
    led: 2,
    buzzer: 2,
    'dc-motor': 2,
    ldr: 2,
    ground: 1,
    breadboard: 400,
    'breadboard-full': 830,
  };

  it('matches exact audited pin counts across registered Stage 1-5 parts', () => {
    const all = getAllParts();
    expect(all.length).toBeGreaterThanOrEqual(44);
    for (const [partId, expectedPins] of Object.entries(EXPECTED_PIN_COUNTS)) {
      const part = getPartDefinition(partId);
      expect(part, `Missing part ${partId}`).toBeDefined();
      expect(part!.pins.length).toBe(expectedPins);
      expect(part!.pinoutNote?.length ?? 0).toBeGreaterThan(10);
    }
  });

  it('matches official Arduino Uno R3 header pin names including PWM, analog, I2C, and power pins', () => {
    const uno = getPartDefinition('arduino-uno')!;
    const pinIds = new Set(uno.pins.map((p) => p.id));
    for (const expected of [
      'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13',
      'A0', 'A1', 'A2', 'A3', 'A4', 'A5',
      'SDA', 'SCL', 'AREF', 'IOREF', 'RESET', '3V3', '5V', 'GND', 'GND2', 'GND_TOP', 'VIN',
    ]) {
      expect(pinIds.has(expected)).toBe(true);
    }
  });

  it('uses ON Semi PN2222A TO-92 E-B-C physical left-to-right pin order', () => {
    const npn = getPartDefinition('npn-transistor')!;
    expect(npn.pins.map((p) => p.id)).toEqual(['emitter', 'base', 'collector']);
  });
});

describe('New Stage 5 Part Electrical & Checker Models', () => {
  it('LM35DZ outputs 10mV/°C (0.37V at 37°C)', () => {
    const usb = makePart('u1', 'usb-power', { voltage: 5 });
    const lm35 = makePart('t1', 'lm35', { temperatureC: 37 });
    const gnd = makePart('g1', 'ground');
    const wires = [
      wire('w1', 'u1', 'vcc', 't1', 'vcc'),
      wire('w2', 'u1', 'gnd', 'g1', 'gnd'),
      wire('w3', 't1', 'gnd', 'g1', 'gnd'),
    ];
    const snap = solveCircuitDC([usb, lm35, gnd], wires);
    const vout = snap.partStates.t1.pinVoltages.vout;
    expect(vout).toBeCloseTo(0.37, 2);
  });

  it('SRD-05V relay warns when driven straight by Arduino digital pin without transistor', () => {
    const uno = makePart('uno1', 'arduino-uno');
    const rel = makePart('r1', 'relay');
    const gnd = makePart('g1', 'ground');
    const wires = [
      wire('w1', 'uno1', 'D13', 'r1', 'coil1'),
      wire('w2', 'r1', 'coil2', 'g1', 'gnd'),
      wire('w3', 'uno1', 'GND', 'g1', 'gnd'),
    ];
    const snap = solveCircuitDC([uno, rel, gnd], wires);
    const diags = runSmartChecker([uno, rel, gnd], wires, snap);
    expect(diags.some((d) => d.id.startsWith('rel_uno_'))).toBe(true);
  });

  it('5161AS 7-segment solves ~13.6mA per segment with 220Ω resistor on 5V', () => {
    const usb = makePart('u1', 'usb-power', { voltage: 5 });
    const res = makePart('r1', 'resistor', { resistance: 220 });
    const seg = makePart('s1', 'seven-segment', { color: 'red' });
    const gnd = makePart('g1', 'ground');
    const wires = [
      wire('w1', 'u1', 'vcc', 'r1', 'a'),
      wire('w2', 'r1', 'b', 's1', 'a'),
      wire('w3', 's1', 'com', 'g1', 'gnd'),
      wire('w4', 'u1', 'gnd', 'g1', 'gnd'),
    ];
    const snap = solveCircuitDC([usb, res, seg, gnd], wires);
    const ma = Math.max(0, -(snap.partStates.s1.pinCurrents.a ?? 0)) * 1000;
    expect(ma).toBeGreaterThan(12);
    expect(ma).toBeLessThan(16);
  });

  it('breadboard bridges + rail horizontally across tie-points', () => {
    const usb = makePart('u1', 'usb-power', { voltage: 5 });
    const bb = makePart('bb1', 'breadboard');
    const res = makePart('r1', 'resistor', { resistance: 1000 });
    const gnd = makePart('g1', 'ground');
    const wires = [
      wire('w1', 'u1', 'vcc', 'bb1', 'tp1'),
      wire('w2', 'bb1', 'tp6', 'r1', 'a'),
      wire('w3', 'r1', 'b', 'g1', 'gnd'),
      wire('w4', 'u1', 'gnd', 'g1', 'gnd'),
    ];
    const snap = solveCircuitDC([usb, bb, res, gnd], wires);
    expect(snap.partStates.bb1.pinVoltages.tp6).toBeGreaterThan(4.9);
  });
});

describe('Examples (10 Minor + 5 Major), Result Report BOM & Share URL', () => {
  it('provides 10 Minor and 5 Major examples with valid parts, wires, and sketches', () => {
    expect(MINOR_EXAMPLES.length).toBe(10);
    expect(MAJOR_EXAMPLES.length).toBe(5);
    expect(STARTER_EXAMPLES.length).toBe(15);

    for (const ex of STARTER_EXAMPLES) {
      const instMap = new Map(ex.project.parts.map((p) => [p.instanceId, p]));
      for (const p of ex.project.parts) {
        const def = getPartDefinition(p.partId);
        expect(def, `Missing definition ${p.partId} in ${ex.id}`).toBeDefined();
      }
      for (const w of ex.project.wires) {
        const fromInst = instMap.get(w.from.partInstanceId);
        const toInst = instMap.get(w.to.partInstanceId);
        expect(fromInst, `Bad from instance in ${ex.id}`).toBeDefined();
        expect(toInst, `Bad to instance in ${ex.id}`).toBeDefined();
        const fromDef = getPartDefinition(fromInst!.partId)!;
        const toDef = getPartDefinition(toInst!.partId)!;
        expect(fromDef.pins.some((pin) => pin.id === w.from.pinId)).toBe(true);
        expect(toDef.pins.some((pin) => pin.id === w.to.pinId)).toBe(true);
      }
      if (ex.project.arduinoCode.trim().length > 0) {
        const compiled = compileArduinoSketch(ex.project.arduinoCode);
        expect(compiled.ok, `Compile error in ${ex.id}: ${compiled.error}`).toBe(true);
      }
    }
  });

  it('builds grouped Result Report with BOM quantities and valid CSV export', () => {
    const ex = MAJOR_EXAMPLES.find((e) => e.id === 'digital-counter-display')!;
    const snap = solveCircuitDC(ex.project.parts, ex.project.wires);
    const diags = runSmartChecker(ex.project.parts, ex.project.wires, snap);
    const report = buildCircuitReport({
      parts: ex.project.parts,
      wires: ex.project.wires,
      snapshot: snap,
      diagnostics: diags,
      isRunning: true,
    });
    const r220 = report.partsList.find((item) => item.partNumber.includes('220'));
    expect(r220?.quantity).toBe(5);
    expect(report.totalComponentCount).toBeGreaterThanOrEqual(7);
    const csv = bomToCsv(report);
    expect(csv).toContain('Qty,Part Name,Part Number');
    expect(csv).toContain('5161AS');
  });

  it('round-trips projects losslessly via Shareable URL hash encoding', () => {
    const ex = MINOR_EXAMPLES[0];
    const encoded = encodeProjectSharePayload(ex.project);
    const decoded = decodeProjectSharePayload(encoded);
    expect(decoded.projectName).toBe(ex.project.projectName);
    expect(decoded.parts.length).toBe(ex.project.parts.length);
    const url = buildShareUrl(ex.project, 'https://example.github.io/circuitforge/');
    const hashPart = `#${url.split('#')[1]}`;
    const fromHash = readSharedProjectFromHash(hashPart);
    expect(fromHash?.projectName).toBe(ex.project.projectName);
  });
});
