import { describe, expect, it } from 'vitest';
import '@/parts';
import { solveCircuitDC } from '@/engine/mnaSolver';
import { getPartDefinition } from '@/parts/registry';
import { PartInstance, WireInstance } from '@/parts/types';

function mk(instanceId: string, partId: string, props: Record<string, unknown> = {}): PartInstance {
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

describe('Wave 5: Live Sensor Environment Sliders & Real World Mode', () => {
  it('matches datasheet transfer curves across temperature, light, distance, gas, sound, soil moisture, motion, and current sensors', () => {
    const usb = mk('usb', 'usb-power');
    const gnd = mk('gnd', 'ground');

    // 1. Temperature (LM35: 10 mV/°C -> 37°C = 0.37V, 100°C = 1.00V; TMP36: 0.5V + 10 mV/°C -> 25°C = 0.75V)
    const lm35Low = solveCircuitDC(
      [usb, gnd, mk('lm', 'lm35', { temperatureC: 37 })],
      [
        { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 'lm', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'lm', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      ],
      0,
      true
    );
    expect(lm35Low.partStates.lm.pinVoltages.vout).toBeCloseTo(0.37, 2);

    const lm35High = solveCircuitDC(
      [usb, gnd, mk('lm', 'lm35', { temperatureC: 100 })],
      [
        { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 'lm', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'lm', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      ],
      0,
      true
    );
    expect(lm35High.partStates.lm.pinVoltages.vout).toBeCloseTo(1.0, 2);

    const tmp36 = solveCircuitDC(
      [usb, gnd, mk('t36', 'tmp36', { tempC: 25 })],
      [
        { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 't36', pinId: 'vs' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 't36', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      ],
      0,
      true
    );
    expect(tmp36.partStates.t36.pinVoltages.vout).toBeCloseTo(0.75, 2);

    // 2. Light (LDR divider with 10kΩ pull-down: 100% light => 500Ω -> Vdiv = 5 * 10000 / 10500 = 4.76V; 0% => 100kΩ -> 0.45V)
    const rFixed = mk('r10k', 'resistor', { resistance: 10000 });
    const ldrWires: WireInstance[] = [
      { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 'ldr', pinId: 'a' }, color: '#f43f5e' },
      { id: 'w2', from: { partInstanceId: 'ldr', pinId: 'b' }, to: { partInstanceId: 'r10k', pinId: 'a' }, color: '#fbbf24' },
      { id: 'w3', from: { partInstanceId: 'r10k', pinId: 'b' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      { id: 'w4', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
    ];
    const ldrBright = solveCircuitDC([usb, gnd, rFixed, mk('ldr', 'ldr', { lightLevelPct: 100 })], ldrWires, 0, true);
    const ldrDark = solveCircuitDC([usb, gnd, rFixed, mk('ldr', 'ldr', { lightLevelPct: 0 })], ldrWires, 0, true);
    expect(ldrBright.partStates.ldr.pinVoltages.b).toBeCloseTo(4.76, 1);
    expect(ldrDark.partStates.ldr.pinVoltages.b).toBeCloseTo(0.45, 1);

    // 3. Distance (HC-SR04: 200cm / 400cm * 5V = 2.50V)
    const sonar = solveCircuitDC(
      [usb, gnd, mk('sr', 'ultrasonic-hcsr04', { distanceCm: 200 })],
      [
        { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 'sr', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'sr', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      ],
      0,
      true
    );
    expect(sonar.partStates.sr.pinVoltages.echo).toBeCloseTo(2.5, 2);

    // 4. Gas (MQ-2: 1000 ppm -> 0.5 + 0.5*4.2 = 2.60V AO; DO triggers LOW at >=600 ppm)
    const mq2 = solveCircuitDC(
      [usb, gnd, mk('mq', 'mq2-gas', { gasPpm: 1000 })],
      [
        { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 'mq', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'mq', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      ],
      0,
      true
    );
    expect(mq2.partStates.mq.pinVoltages.ao_pin).toBeCloseTo(2.6, 2);
    expect(mq2.partStates.mq.pinVoltages.do_pin).toBeCloseTo(0, 1);

    // 5. Sound (KY-037: 70dB -> 0.3 + (40/80)*4.2 = 2.40V)
    const sound = solveCircuitDC(
      [usb, gnd, mk('snd', 'sound-sensor', { soundDb: 70 })],
      [
        { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 'snd', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'snd', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      ],
      0,
      true
    );
    expect(sound.partStates.snd.pinVoltages.ao_pin).toBeCloseTo(2.4, 2);

    // 6. Soil moisture (50% -> 4.5 - 0.5*3.5 = 2.75V)
    const soil = solveCircuitDC(
      [usb, gnd, mk('soil', 'soil-moisture', { moisturePct: 50 })],
      [
        { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 'soil', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'soil', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      ],
      0,
      true
    );
    expect(soil.partStates.soil.pinVoltages.ao_pin).toBeCloseTo(2.75, 2);

    // 7. Motion (PIR: 80% -> 3.3V, 10% -> 0V)
    const pirOn = solveCircuitDC(
      [usb, gnd, mk('pir', 'pir-sensor', { motionPct: 80 })],
      [
        { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 'pir', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'pir', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      ],
      0,
      true
    );
    expect(pirOn.partStates.pir.pinVoltages.out).toBeCloseTo(3.3, 2);

    // 8. Current (ACS712-05B: 2.5V + 0.185 * 2.0A = 2.87V)
    const acs = solveCircuitDC(
      [usb, gnd, mk('cur', 'acs712', { sensedCurrentA: 2.0 })],
      [
        { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 'cur', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'cur', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      ],
      0,
      true
    );
    expect(acs.partStates.cur.pinVoltages.out).toBeCloseTo(2.87, 2);

    // 9. Humidity (DHT11 powered pull-up) + 10. Pressure (FSR-402 resistance drops with force; BMP280 range)
    const dht = solveCircuitDC(
      [usb, gnd, mk('dht', 'dht11', { temperatureC: 24, humidityPct: 75 })],
      [
        { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 'dht', pinId: 'vcc' }, color: '#f43f5e' },
        { id: 'w2', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
        { id: 'w3', from: { partInstanceId: 'dht', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      ],
      0,
      true
    );
    expect(dht.partStates.dht.pinVoltages.data).toBeGreaterThan(4.0);
    expect(getPartDefinition('bmp280')!.propertySchema.some((f) => f.key === 'pressureHpa')).toBe(true);
    expect(getPartDefinition('fsr-402')!.getLiveReading!({ pinVoltages: {}, pinCurrents: {}, powerWatts: 0, simTimeSec: 0 }, { forceGrams: 500 })?.label).toContain('500g');
  });

  it('adds bounded noise and drift over time when Real world mode is enabled, while remaining exact when disabled', () => {
    const usb = mk('usb', 'usb-power');
    const gnd = mk('gnd', 'ground');
    const lm = mk('lm', 'lm35', { temperatureC: 50 });
    const wires: WireInstance[] = [
      { id: 'w1', from: { partInstanceId: 'usb', pinId: 'vcc' }, to: { partInstanceId: 'lm', pinId: 'vcc' }, color: '#f43f5e' },
      { id: 'w2', from: { partInstanceId: 'usb', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
      { id: 'w3', from: { partInstanceId: 'lm', pinId: 'gnd' }, to: { partInstanceId: 'gnd', pinId: 'gnd' }, color: '#14b8a6' },
    ];

    const idealA = solveCircuitDC([usb, gnd, lm], wires, 0.5, true, undefined, false);
    const idealB = solveCircuitDC([usb, gnd, lm], wires, 3.2, true, undefined, false);
    expect(idealA.partStates.lm.pinVoltages.vout).toBeCloseTo(0.5, 4);
    expect(idealB.partStates.lm.pinVoltages.vout).toBeCloseTo(0.5, 4);

    const rwA = solveCircuitDC([usb, gnd, lm], wires, 0.5, true, undefined, true);
    const rwB = solveCircuitDC([usb, gnd, lm], wires, 3.2, true, undefined, true);
    const vA = rwA.partStates.lm.pinVoltages.vout;
    const vB = rwB.partStates.lm.pinVoltages.vout;
    // Bounded within ±10mV (±1°C) of ideal 0.50V, and drifts across timestamps
    expect(Math.abs(vA - 0.5)).toBeLessThan(0.015);
    expect(Math.abs(vB - 0.5)).toBeLessThan(0.015);
    expect(vA).not.toBeCloseTo(vB, 4);
  });
});
