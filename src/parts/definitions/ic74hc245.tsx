import { PartDefinition } from '../types';
import { SimplePinSpec } from '../helpers/stage8Helpers';
import { buildDipPins, checkSupplyBounds, GrittyDipIcBody } from '../helpers/illustratedParts';

const PINS = buildDipPins(
  [
    { id: 'dir', name: 'Pin 1: DIR Direction (HIGH=A→B)', shortLabel: 'DIR', type: 'digital' },
    { id: 'a0', name: 'Pin 2: A0 Bus A Bit 0', shortLabel: 'A0', type: 'digital' },
    { id: 'a1', name: 'Pin 3: A1 Bus A Bit 1', shortLabel: 'A1', type: 'digital' },
    { id: 'a2', name: 'Pin 4: A2 Bus A Bit 2', shortLabel: 'A2', type: 'digital' },
    { id: 'a3', name: 'Pin 5: A3 Bus A Bit 3', shortLabel: 'A3', type: 'digital' },
    { id: 'a4', name: 'Pin 6: A4 Bus A Bit 4', shortLabel: 'A4', type: 'digital' },
    { id: 'a5', name: 'Pin 7: A5 Bus A Bit 5', shortLabel: 'A5', type: 'digital' },
    { id: 'a6', name: 'Pin 8: A6 Bus A Bit 6', shortLabel: 'A6', type: 'digital' },
    { id: 'a7', name: 'Pin 9: A7 Bus A Bit 7', shortLabel: 'A7', type: 'digital' },
    { id: 'gnd', name: 'Pin 10: GND Ground', shortLabel: 'GND', type: 'ground', optional: false },
  ] as SimplePinSpec[],
  [
    { id: 'b7', name: 'Pin 11: B7 Bus B Bit 7', shortLabel: 'B7', type: 'digital' },
    { id: 'b6', name: 'Pin 12: B6 Bus B Bit 6', shortLabel: 'B6', type: 'digital' },
    { id: 'b5', name: 'Pin 13: B5 Bus B Bit 5', shortLabel: 'B5', type: 'digital' },
    { id: 'b4', name: 'Pin 14: B4 Bus B Bit 4', shortLabel: 'B4', type: 'digital' },
    { id: 'b3', name: 'Pin 15: B3 Bus B Bit 3', shortLabel: 'B3', type: 'digital' },
    { id: 'b2', name: 'Pin 16: B2 Bus B Bit 2', shortLabel: 'B2', type: 'digital' },
    { id: 'b1', name: 'Pin 17: B1 Bus B Bit 1', shortLabel: 'B1', type: 'digital' },
    { id: 'b0', name: 'Pin 18: B0 Bus B Bit 0', shortLabel: 'B0', type: 'digital' },
    { id: 'oe', name: 'Pin 19: ~OE Tri-State Enable (Low)', shortLabel: 'OE', type: 'digital' },
    { id: 'vcc', name: 'Pin 20: VCC (2.0V–6.0V)', shortLabel: 'VCC', type: 'power', maxV: 6, optional: false },
  ] as SimplePinSpec[],
  92,
  18,
  16
);

export const ic74hc245Part: PartDefinition = {
  id: 'ic-74hc245',
  name: '74HC245 Octal Bus Transceiver (DIP-20)',
  category: 'ic',
  subcategory: 'CMOS & Logic ICs',
  modelQuality: 'simplified',
  datasheetUrl: 'https://www.ti.com/lit/ds/symlink/sn74hc245.pdf',
  description: 'Bidirectional 8-bit 3-state bus transceiver/buffer IC for data bus isolation & driving (DIP-20).',
  pinoutNote: 'Datasheet Ref: TI SN74HC245N DIP-20 exact flow-through pins 1..20.',
  tags: ['74hc245', 'buffer', 'transceiver', 'bus', 'octal', 'tri-state', 'dip20'],
  width: 92,
  height: 184,
  defaultProps: {},
  propertySchema: [],
  pins: PINS,
  bomSpec: () => ({ partName: 'SN74HC245N Octal Bus Transceiver', partNumber: 'SN74HC245N', valueLabel: '8-Bit Tri-State DIP-20', category: 'ICs & Logic', approxCostUsd: 0.65 }),
  getElectricalElements: ({ instance, pinNetMap }) => [
    { kind: 'resistor', id: `hc245_q_${instance.instanceId}`, nodeA: pinNetMap.vcc, nodeB: pinNetMap.gnd, resistance: 9500, pinAId: 'vcc', pinBId: 'gnd' },
  ],
  checkerRules: [({ instance, pinNetMap, runtime }) => checkSupplyBounds({ name: '74HC245', instanceId: instance.instanceId, pinNetMap, runtime, minV: 2, maxV: 6 })],
  getLiveReading: (runtime) => ({ label: `VCC ${(runtime.pinVoltages.vcc ?? 0).toFixed(1)}V • 8-Bit Buf` }),
  renderSvg: () => <GrittyDipIcBody width={92} height={184} title="74HC245" subtitle="8B XCEIVER" />,
};
