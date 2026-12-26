import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'a', name: 'Pin 1: A Select LSB', shortLabel: 'A', type: 'digital' },
    { id: 'b', name: 'Pin 2: B Select Mid', shortLabel: 'B', type: 'digital' },
    { id: 'c', name: 'Pin 3: C Select MSB', shortLabel: 'C', type: 'digital' },
    { id: 'g2a', name: 'Pin 4: ~G2A Enable Low', shortLabel: 'G2A', type: 'digital' },
    { id: 'g2b', name: 'Pin 5: ~G2B Enable Low', shortLabel: 'G2B', type: 'digital' },
    { id: 'g1', name: 'Pin 6: G1 Enable High', shortLabel: 'G1', type: 'digital' },
    { id: 'y7', name: 'Pin 7: ~Y7 Output 7 (Low)', shortLabel: 'Y7', type: 'output' },
    { id: 'gnd', name: 'Pin 8: GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'y6', name: 'Pin 9: ~Y6 Output 6', shortLabel: 'Y6', type: 'output' },
    { id: 'y5', name: 'Pin 10: ~Y5 Output 5', shortLabel: 'Y5', type: 'output' },
    { id: 'y4', name: 'Pin 11: ~Y4 Output 4', shortLabel: 'Y4', type: 'output' },
    { id: 'y3', name: 'Pin 12: ~Y3 Output 3', shortLabel: 'Y3', type: 'output' },
    { id: 'y2', name: 'Pin 13: ~Y2 Output 2', shortLabel: 'Y2', type: 'output' },
    { id: 'y1', name: 'Pin 14: ~Y1 Output 1', shortLabel: 'Y1', type: 'output' },
    { id: 'y0', name: 'Pin 15: ~Y0 Output 0', shortLabel: 'Y0', type: 'output' },
    { id: 'vcc', name: 'Pin 16: VCC (2.0V–6.0V)', shortLabel: 'VCC', type: 'power', maxV: 6, optional: false },
  ] as SimplePinSpec[],
  88,
  18,
  16
);

export const ic74hc138Part: PartDefinition = {
  id: 'ic-74hc138',
  name: '74HC138 3-to-8 Line Decoder (DIP-16)',
  category: 'ic',
  subcategory: 'CMOS & Logic ICs',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/sn74hc138.pdf',
  description: 'High-speed 3-to-8 active-LOW decoder/demultiplexer for SPI chip-select expansion (DIP-16).',
  pinoutNote: 'Datasheet Ref: TI SN74HC138N DIP-16 exact pins 1..16.',
  tags: ['74hc138', 'decoder', 'demux', '3-to-8', 'chip-select', 'logic', 'ti'],
  width: 88,
  height: 148,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'SN74HC138N 3-to-8 Line Decoder', partNumber: 'SN74HC138N', valueLabel: '3:8 Active-Low DIP-16', category: 'ICs & Logic', approxCostUsd: 0.55 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `hc138_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 11000, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: '74HC138', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2, maxV: 6 })],
  getLiveReading: (runtime) => ({ label: `VCC ${(runtime.pinVoltages.vcc ?? 0).toFixed(1)}V • 3:8 Dec` }),
  renderSvg: () => <GrittyDipIcBody width={88} height={148} title="74HC138" subtitle="3:8 DECODER" />,
};
