import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDisplayBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'scl', name: 'SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'top', fixedCoord: 0, startOffset: 38, pitch: 18 }
);

export const oledSh1106Part: PartDefinition<{ text: string }> = {
  id: 'oled-sh1106',
  name: 'SH1106 1.3" 128×64 OLED',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://github.com/olikraus/u8g2/wiki/fntgrp',
  description: '1.3" 128×64 monochrome I2C OLED display (SH1106). Watch VCC/GND order compared to SSD1306.',
  pinoutNote: 'Datasheet Ref: SH1106 1.3" I2C (4 pins: VCC, GND, SCL, SDA). Note swapped VCC/GND order! Simplified model.',
  tags: ['oled', 'sh1106', '1.3', '128x64', 'display', 'i2c'],
  width: 132,
  height: 112,
  defaultProps: { text: 'SH1106 1.3"' },
  propertySchema: [{ key: 'text', label: 'Screen Line', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({
    partName: '1.3" SH1106 I2C 128×64 OLED',
    partNumber: 'SH1106-130',
    valueLabel: '3.3–5V • I2C 0x3C',
    category: 'Displays',
    approxCostUsd: 3.9,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `sh1106_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 240, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) =>
    checkSupplyBounds({ name: 'SH1106 OLED', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 })],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return (
      <IllustratedDisplayBody
        width={132}
        height={112}
        title="SH1106 128x64"
        pcbColor="#1d4ed8"
        screenFg="#f8fafc"
        lines={[String(instance.props.text || 'SH1106 1.3"'), 'U8G2 I2C 0x3C']}
        isRunning={isRunning && v >= 2.8}
      />
    );
  },
};
