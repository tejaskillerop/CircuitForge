import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDisplayBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'scl', name: 'SCL (I2C Clock)', shortLabel: 'SCL', type: 'digital' },
    { id: 'sda', name: 'SDA (I2C Data)', shortLabel: 'SDA', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'left', fixedCoord: 0, startOffset: 16, pitch: 12 }
);

export const oledSsd1306128x32Part: PartDefinition<{ text: string }> = {
  id: 'oled-ssd1306-128x32',
  name: 'SSD1306 128×32 OLED (0.91")',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://cdn-shop.adafruit.com/datasheets/SSD1306.pdf',
  description: 'Slim 0.91" 128×32 monochrome I2C OLED display (0x3C) with 4-pin side header.',
  pinoutNote: 'Datasheet Ref: SSD1306 128×32 (4 pins: GND, VCC, SCL, SDA). Simplified power load & text preview.',
  tags: ['oled', 'ssd1306', '128x32', 'display', 'i2c'],
  width: 144,
  height: 68,
  defaultProps: { text: 'READY 128x32' },
  propertySchema: [{ key: 'text', label: 'Display Preview Text', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({
    partName: '0.91" 128×32 I2C OLED Display (SSD1306)',
    partNumber: 'SSD1306-128X32',
    valueLabel: '3.3–5V • I2C 0x3C',
    category: 'Displays',
    approxCostUsd: 2.5,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `oled32_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 280, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) =>
    checkSupplyBounds({ name: 'SSD1306 128×32 OLED', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 })],
  getLiveReading: (runtime) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return { label: v >= 2.8 ? `OLED 128×32 ON (${v.toFixed(1)}V)` : 'Off', status: v > 5.5 ? 'danger' : 'normal' };
  },
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return (
      <IllustratedDisplayBody
        width={144}
        height={68}
        title="SSD1306 128x32"
        pcbColor="#1e293b"
        screenFg="#38bdf8"
        lines={[String(instance.props.text || 'READY 128x32')]}
        isRunning={isRunning && v >= 2.8}
      />
    );
  },
};
