import { describe, expect, it } from 'vitest';
import '@/parts';
import { getPartDefinition } from '@/parts/registry';
import { getResistorColorBands, RESISTOR_DIGIT_COLORS } from '@/parts/definitions/resistor';

describe('Stage 7 Wave 1: Datasheet Pin Counts, Names & Color Bands', () => {
  it('Arduino Uno R3 has exact 37 datasheet pins including D0-13, PWM, RX/TX, A0-A5 (SDA/SCL), Power, AREF/GND beside D13, and 6-pin ICSP', () => {
    const uno = getPartDefinition('arduino-uno')!;
    expect(uno.pins).toHaveLength(37);

    const byId = new Map(uno.pins.map((p) => [p.id, p]));
    // RX / TX
    expect(byId.get('D0')?.name).toContain('RX');
    expect(byId.get('D1')?.name).toContain('TX');
    // PWM markers on D3, D5, D6, D9, D10, D11
    for (const pwm of ['D3', 'D5', 'D6', 'D9', 'D10', 'D11']) {
      expect(byId.get(pwm)?.electricalType).toBe('pwm');
      expect(byId.get(pwm)?.name).toContain('PWM');
    }
    // Analog A0..A5 with A4=SDA and A5=SCL
    expect(byId.get('A4')?.name).toContain('SDA');
    expect(byId.get('A5')?.name).toContain('SCL');
    // Power header + AREF & extra GND beside D13
    for (const p of ['IOREF', 'RESET', '3V3', '5V', 'GND', 'GND2', 'VIN', 'GND_TOP', 'AREF', 'SDA', 'SCL']) {
      expect(byId.has(p)).toBe(true);
    }
    // ICSP 6-pin header
    for (const p of ['ICSP_MISO', 'ICSP_VCC', 'ICSP_SCK', 'ICSP_MOSI', 'ICSP_RST', 'ICSP_GND']) {
      expect(byId.has(p)).toBe(true);
    }
  });

  it('Resistor, LED, 9V Battery, DC Motor, and Ground match exact datasheet pin counts & names', () => {
    const r = getPartDefinition('resistor')!;
    expect(r.pins.map((p) => p.id)).toEqual(['a', 'b']);

    const led = getPartDefinition('led')!;
    expect(led.pins.map((p) => p.id)).toEqual(['anode', 'cathode']);

    const bat = getPartDefinition('battery')!;
    expect(bat.pins.map((p) => p.id)).toEqual(['pos', 'neg']);

    const mot = getPartDefinition('dc-motor')!;
    expect(mot.pins.map((p) => p.id)).toEqual(['a', 'b']);

    const gnd = getPartDefinition('ground')!;
    expect(gnd.pins.map((p) => p.id)).toEqual(['gnd']);
  });

  it('computes real IEC 60062 resistor color bands & tolerance band from ohm value', () => {
    // 330 ohm +/-5% -> Orange(3), Orange(3), Brown(x10), Gold(5%)
    const [b1, b2, b3, bTol] = getResistorColorBands(330, 5);
    expect(b1).toBe(RESISTOR_DIGIT_COLORS[3]);
    expect(b2).toBe(RESISTOR_DIGIT_COLORS[3]);
    expect(b3).toBe(RESISTOR_DIGIT_COLORS[1]);
    expect(bTol).toBe('#eab308');

    // 10k ohm +/-1% -> Brown(1), Black(0), Orange(x1k), Brown(1%)
    const [k1, k2, k3, kTol] = getResistorColorBands(10_000, 1);
    expect(k1).toBe(RESISTOR_DIGIT_COLORS[1]);
    expect(k2).toBe(RESISTOR_DIGIT_COLORS[0]);
    expect(k3).toBe(RESISTOR_DIGIT_COLORS[3]);
    expect(kTol).toBe('#7c3f1d');

    // 4.7 ohm +/-5% -> Yellow(4), Violet(7), Gold(x0.1), Gold(5%)
    const [s1, s2, s3] = getResistorColorBands(4.7, 5);
    expect(s1).toBe(RESISTOR_DIGIT_COLORS[4]);
    expect(s2).toBe(RESISTOR_DIGIT_COLORS[7]);
    expect(s3).toBe('#eab308');
  });
});
