import { PartDefinition } from '../types';
import { buildSingleRowPins, SimplePinSpec } from '../helpers/stage8Helpers';
import { checkSupplyBounds, IllustratedDisplayBody } from '../helpers/illustratedParts';

const PINS = buildSingleRowPins(
  [
    { id: 'vcc', name: 'VCC (3.3V–5V)', shortLabel: 'VCC', type: 'power', maxV: 5.5, optional: false },
    { id: 'gnd', name: 'GND (0V)', shortLabel: 'GND', type: 'ground', optional: false },
    { id: 'sda', name: 'SDA (I2C Data 0x70)', shortLabel: 'SDA', type: 'digital' },
    { id: 'scl', name: 'SCL (I2C Clock 0x70)', shortLabel: 'SCL', type: 'digital' },
  ] as SimplePinSpec[],
  { side: 'bottom', fixedCoord: 96, startOffset: 24, pitch: 18 }
);

export const ht16k33MatrixPart: PartDefinition<{ pattern: string }> = {
  id: 'ht16k33-matrix',
  name: 'HT16K33 I2C 8×8 Matrix',
  category: 'output',
  subcategory: 'Displays & Readouts',
  modelQuality: 'simplified',
  datasheetUrl: 'https://cdn-shop.adafruit.com/datasheets/ht16K33v110.pdf',
  description: 'I2C RAM-mapped 8×8 LED matrix backpack (`0x70–0x77`). Only needs SDA + SCL.',
  pinoutNote: 'Datasheet Ref: Holtek HT16K33 Backpack (VCC, GND, SDA, SCL). Simplified glow preview.',
  tags: ['ht16k33', 'matrix', 'i2c', '8x8', 'backpack'],
  width: 102,
  height: 96,
  defaultProps: { pattern: 'SMILE :)' },
  propertySchema: [{ key: 'pattern', label: 'Matrix Label', type: 'text' }],
  pins: PINS,
  bomSpec: () => ({ partName: 'HT16K33 8×8 I2C Matrix Backpack', partNumber: 'ADA-870', valueLabel: '3.3–5V • I2C 0x70', category: 'Displays', approxCostUsd: 9.95 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `ht16_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 95, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: 'HT16K33 Matrix', instanceId: instance.instanceId, pinNetMap, runtime, minV: 3.0, maxV: 5.5 })],
  renderSvg: ({ instance, isRunning, runtime }) => {
    const v = (runtime.pinVoltages.vcc ?? 0) - (runtime.pinVoltages.gnd ?? 0);
    return <IllustratedDisplayBody width={102} height={96} title="HT16K33" pcbColor="#1d4ed8" screenFg="#fb923c" lines={[String(instance.props.pattern || 'SMILE :)')]} isRunning={isRunning && v >= 2.8} />;
  },
};
