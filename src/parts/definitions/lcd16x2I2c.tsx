import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDisplayBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'vcc', name: 'VCC (+5V typ)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'sda', name: 'SDA (I2C Data 0x27)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL (I2C Clock 0x27)', shortLabel: 'SCL', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'left', fixedCoord: 0, startOffset: 18, pitch: 15 }
);

export const lcd16x2I2cPart: PartDefinition<{ line1: string; line2: string }> = {
  id: 'lcd-16x2-i2c',
  name: '16×2 LCD (I2C Backpack)',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/pcf8574.pdf',
  description: '16×2 character LCD with pre-soldered PCF8574 I2C backpack reducing 16 pins down to 4.',
  pinoutNote: 'Datasheet Ref: HD44780 + PCF8574 I2C backpack (GND, VCC, SDA, SCL — address 0x27 or 0x3F). Simplified character preview.',
  tags: ['lcd', '16x2', 'i2c', 'pcf8574', 'hd44780', 'display'],
  model3d: { kind: 'lcd-16x2-i2c' },
  width: 184,
  height: 82,
  defaultProps: { line1: 'CircuitForge 5V', line2: 'I2C Addr: 0x27' },
  propertySchema: [
    { key: 'line1', label: 'Row 1 Text', type: 'text' },
    { key: 'line2', label: 'Row 2 Text', type: 'text' },
  ],
  pins: PINS,
  bomSpec: () => ({
    partName: '16×2 Character LCD with PCF8574 I2C Backpack',
    partNumber: 'LCD1602-I2C',
    valueLabel: '5V • I2C 4-Pin',
    category: 'Displays',
    approxCostUsd: 3.4,
  }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `lcd16i2c_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 220, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) =>
    checkSupplyBounds({ name: '16×2 I2C LCD', instanceId: instance.instanceId, pinNetMap, runtime, minV: 4.5, maxV: 5.5 })],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return (
      <IllustratedDisplayBody
        width={184}
        height={82}
        title="16×2 I2C LCD"
        pcbColor="#15803d"
        screenBg="#0369a1"
        screenFg="#f0f9ff"
        lines={[
          String(instance.props.line1 || 'CircuitForge 5V').slice(0, 16),
          String(instance.props.line2 || 'I2C Addr: 0x27').slice(0, 16),
        ]}
        isRunning={isRunning && v >= 4.2}
      />
    );
  },
};
