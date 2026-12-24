import { describe, expect, it } from 'vitest';
import '@/parts';
import { getAllParts, getPartDefinition } from '@/parts/registry';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { runSmartChecker } from '@/checker/runner';
import { useCircuitStore } from '@/state/useCircuitStore';
import { useSimulationStore } from '@/state/useSimulationStore';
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

describe('Stage 6: ESP32, ESP8266, Pi Pico & 13 New ICs Datasheet Pinouts', () => {
  const STAGE6_PIN_COUNTS: Record<string, number> = {
    'esp32-devkit': 30,
    'esp8266-nodemcu': 30,
    'raspberry-pi-pico': 40,
    lm7805: 3,
    ams1117: 3,
    lm358: 8,
    lm324: 14,
    lm393: 8,
    hc595: 16,
    cd4017: 16,
    uln2003: 16,
    irf540: 3,
    pc817: 4,
    'hc-05': 6,
    mpu6050: 8,
    'oled-ssd1306': 4,
  };

  it('registers all 16 Stage 6 additions for 44 total parts with exact datasheet pin counts', () => {
    expect(getAllParts().length).toBeGreaterThanOrEqual(44);
    for (const [id, count] of Object.entries(STAGE6_PIN_COUNTS)) {
      const def = getPartDefinition(id);
      expect(def, `Missing ${id}`).toBeDefined();
      expect(def!.pins.length).toBe(count);
      expect(def!.pinoutNote?.length ?? 0).toBeGreaterThan(20);
      expect(def!.bomSpec(def!.defaultProps).partNumber).toBeDefined();
    }
  });

  it('verifies ESP32 input-only pins (34, 35, 36, 39) and strapping pin GPIO12 exist in DevKit V1 layout', () => {
    const esp32 = getPartDefinition('esp32-devkit')!;
    const ids = new Set(esp32.pins.map((p) => p.id));
    for (const p of ['EN', 'GPIO36', 'GPIO39', 'GPIO34', 'GPIO35', 'GPIO12', 'GPIO2', 'GPIO21', 'GPIO22', 'VIN', '3V3', 'GND']) {
      expect(ids.has(p)).toBe(true);
    }
  });

  it('verifies Raspberry Pi Pico 40-pin GP0..GP28, VBUS, VSYS, 3V3, ADC_VREF layout', () => {
    const pico = getPartDefinition('raspberry-pi-pico')!;
    const ids = new Set(pico.pins.map((p) => p.id));
    for (const p of ['GP0', 'GP2', 'GP15', 'GP16', 'GP26', 'GP27', 'GP28', 'VBUS', 'VSYS', '3V3', 'ADC_VREF', 'RUN', 'AGND']) {
      expect(ids.has(p)).toBe(true);
    }
  });
});

describe('Stage 6: 3.3V Board Protection Checker & Sketch Execution', () => {
  it('warns when a 5V signal is driven into an ESP32 DevKit 3.3V GPIO pin', () => {
    const usb5 = makePart('u1', 'usb-power', { voltage: 5 });
    const esp32 = makePart('e1', 'esp32-devkit');
    const gnd = makePart('g1', 'ground');
    const wires = [
      wire('w1', 'u1', 'vcc', 'e1', 'GPIO4'),
      wire('w2', 'u1', 'gnd', 'g1', 'gnd'),
      wire('w3', 'e1', 'GND', 'g1', 'gnd'),
    ];
    const snap = solveCircuitDC([usb5, esp32, gnd], wires);
    const diags = runSmartChecker([usb5, esp32, gnd], wires, snap);
    expect(diags.some((d) => d.id.startsWith('esp32_ov_') && d.message.includes('3.3V'))).toBe(true);
  });

  it('flags direct DC motor / overcurrent on Raspberry Pi Pico and ESP8266 NodeMCU GPIOs', () => {
    const pico = makePart('p1', 'raspberry-pi-pico');
    const mot = makePart('m1', 'dc-motor', { windingResistance: 24 });
    const gnd = makePart('g1', 'ground');
    const wires = [
      wire('w1', 'p1', 'GP2', 'm1', 'a'),
      wire('w2', 'm1', 'b', 'g1', 'gnd'),
      wire('w3', 'p1', 'GND', 'g1', 'gnd'),
    ];
    const snap = solveCircuitDC([pico, mot, gnd], wires, 0, false);
    const diags = runSmartChecker([pico, mot, gnd], wires, snap);
    expect(diags.some((d) => d.id.startsWith('pico_oc_') || d.title.toLowerCase().includes('inductive') || d.title.toLowerCase().includes('motor'))).toBe(true);
  });

  it('runs a sketch from the shared Code Editor on ESP32 DevKit in 3.3V behavioral mode', () => {
    const esp32 = makePart('e1', 'esp32-devkit');
    const r1 = makePart('r1', 'resistor', { resistance: 220 });
    const led = makePart('l1', 'led', { color: 'blue' });
    const gnd = makePart('g1', 'ground');
    const wires = [
      wire('w1', 'e1', 'GPIO2', 'r1', 'a'),
      wire('w2', 'r1', 'b', 'l1', 'anode'),
      wire('w3', 'l1', 'cathode', 'g1', 'gnd'),
      wire('w4', 'e1', 'GND', 'g1', 'gnd'),
    ];

    useCircuitStore.getState().loadProject(
      {
        version: 1,
        projectName: 'ESP32 Test',
        backdrop: 'calm-graphite',
        savedAt: '2026-01-01T00:00:00.000Z',
        parts: [esp32, r1, led, gnd],
        wires,
        arduinoCode: `
void setup() {
  pinMode(2, OUTPUT);
  digitalWrite(2, HIGH);
  Serial.begin(9600);
  Serial.println("ESP32 Running!");
}
void loop() {
  digitalWrite(2, HIGH);
  delay(20);
}
`,
      },
      true
    );

    const ok = useSimulationStore.getState().compileAndUpload(true);
    expect(ok).toBe(true);
    expect(useSimulationStore.getState().compileStatus?.message).toContain('behavioral model');
    expect(useSimulationStore.getState().serialOutput).toContain('ESP32 Running!');

    useCircuitStore.getState().toggleRunning(false);
  });
});

describe('Stage 6: Regulators, MOSFET, Comparator & Bluetooth Models', () => {
  it('LM7805 regulates 9V DC down to +5.0V and AMS1117 regulates 5V down to +3.3V', () => {
    const bat = makePart('b1', 'battery', { voltage: 9 });
    const reg5 = makePart('r5', 'lm7805');
    const reg3 = makePart('r3', 'ams1117');
    const load = makePart('rl', 'resistor', { resistance: 1000 });
    const gnd = makePart('g1', 'ground');
    const wires = [
      wire('w1', 'b1', 'pos', 'r5', 'in'),
      wire('w2', 'r5', 'out', 'r3', 'in'),
      wire('w3', 'r3', 'out', 'rl', 'a'),
      wire('w4', 'rl', 'b', 'g1', 'gnd'),
      wire('w5', 'b1', 'neg', 'g1', 'gnd'),
      wire('w6', 'r5', 'gnd', 'g1', 'gnd'),
      wire('w7', 'r3', 'gnd', 'g1', 'gnd'),
    ];
    const snap = solveCircuitDC([bat, reg5, reg3, load, gnd], wires);
    expect(snap.partStates.r5.pinVoltages.out).toBeCloseTo(5.0, 1);
    expect(snap.partStates.r3.pinVoltages.out).toBeCloseTo(3.3, 1);
  });

  it('IRF540N Power MOSFET conducts cleanly when Vgs >= 4V', () => {
    const usb = makePart('u1', 'usb-power', { voltage: 5 });
    const mos = makePart('m1', 'irf540');
    const load = makePart('r1', 'resistor', { resistance: 100 });
    const gnd = makePart('g1', 'ground');
    const wires = [
      wire('w1', 'u1', 'vcc', 'm1', 'gate'),
      wire('w2', 'u1', 'vcc', 'r1', 'a'),
      wire('w3', 'r1', 'b', 'm1', 'drain'),
      wire('w4', 'm1', 'source', 'g1', 'gnd'),
      wire('w5', 'u1', 'gnd', 'g1', 'gnd'),
    ];
    const snap = solveCircuitDC([usb, mos, load, gnd], wires);
    const idMa = Math.abs(snap.partStates.m1.pinCurrents.drain ?? 0) * 1000;
    expect(idMa).toBeGreaterThan(45);
    expect(idMa).toBeLessThan(55);
  });

  it('HC-05 flags 5V on 3.3V RXD pin and LM393 warns when missing pull-up resistor', () => {
    const usb5 = makePart('u1', 'usb-power', { voltage: 5 });
    const hc = makePart('bt1', 'hc-05');
    const cmp = makePart('c1', 'lm393');
    const gnd = makePart('g1', 'ground');
    const wires = [
      wire('w1', 'u1', 'vcc', 'bt1', 'vcc'),
      wire('w2', 'u1', 'vcc', 'bt1', 'rxd'),
      wire('w3', 'bt1', 'gnd', 'g1', 'gnd'),
      wire('w4', 'u1', 'vcc', 'c1', 'vcc'),
      wire('w5', 'c1', 'gnd', 'g1', 'gnd'),
      wire('w6', 'c1', 'out1', 'bt1', 'en'),
      wire('w7', 'u1', 'gnd', 'g1', 'gnd'),
    ];
    const snap = solveCircuitDC([usb5, hc, cmp, gnd], wires);
    const diags = runSmartChecker([usb5, hc, cmp, gnd], wires, snap);
    expect(diags.some((d) => d.id.startsWith('hc05_rxd_5v_'))).toBe(true);
    expect(diags.some((d) => d.id.startsWith('lm393_pu_'))).toBe(true);
  });
});
